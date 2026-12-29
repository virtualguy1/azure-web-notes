#!/usr/bin/env bash
set -euo pipefail
umask 077

operation=${1:?Pass plan or apply}
environment=${2:?Pass dev, qa or prod}
case "$environment" in
  dev|qa|prod) ;;
  *) echo 'Unsupported environment.' >&2; exit 2 ;;
esac
case "$operation" in
  plan|apply) ;;
  *) echo 'Unsupported operation.' >&2; exit 2 ;;
esac
[[ "${BUILD_SOURCEBRANCH:?}" == refs/heads/main && "${BUILD_REASON:?}" == Manual ]]

: "${STATE_ACCOUNT:?Missing tfStateAccount}"
: "${STATE_CONTAINER:?Missing tfStateContainer}"
: "${PLAN_DIR:?Missing plan directory}"
: "${TARGET_SUBSCRIPTION:?Missing tfTargetSubscription}"
: "${SYSTEM_ACCESSTOKEN:?Pipeline job token is required for OIDC}"
: "${SYSTEM_OIDCREQUESTURI:?Azure DevOps OIDC endpoint is required}"
[[ "$STATE_ACCOUNT" =~ ^[a-z0-9]{3,24}$ && "$STATE_CONTAINER" =~ ^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$ ]]

export ARM_USE_OIDC=true ARM_USE_AZUREAD=true ARM_USE_CLI=false
export ARM_CLIENT_ID="${servicePrincipalId:?Use an ARM workload identity federation connection}"
export ARM_TENANT_ID="${tenantId:?AzureCLI task must expose the tenant ID}"
export ARM_SUBSCRIPTION_ID
ARM_SUBSCRIPTION_ID=$(az account show --query id --output tsv)
[[ "${ARM_SUBSCRIPTION_ID,,}" == "${TARGET_SUBSCRIPTION,,}" ]] || {
  echo 'Service connection uses an unexpected Azure subscription.' >&2
  exit 2
}
export ARM_OIDC_AZURE_SERVICE_CONNECTION_ID="${AZURESUBSCRIPTION_SERVICE_CONNECTION_ID:?AzureCLI task must expose the connection ID}"
# Both Terraform components can request a fresh assertion through SYSTEM_OIDC*.
# Never persist the AzureCLI task's short-lived assertion in a plan or artifact.
unset idToken ARM_OIDC_TOKEN ARM_OIDC_TOKEN_FILE_PATH || true

terraform_root=labs/nextops
state_key="nextops-${environment}.tfstate"
plan_file="$PLAN_DIR/nextops.tfplan"
context_digest=$(printf '%s\n' "$BUILD_BUILDID" "$BUILD_SOURCEVERSION" "$environment" \
  "$STATE_ACCOUNT" "$STATE_CONTAINER" "$state_key" "$ARM_TENANT_ID" "$ARM_SUBSCRIPTION_ID" \
  "$(terraform version -json | jq -r .terraform_version)" \
  "$(sha256sum "$terraform_root/.terraform.lock.hcl" | cut -d ' ' -f 1)" | sha256sum | cut -d ' ' -f 1)

if [[ "$operation" == apply ]]; then
  [[ "${EXPECTED_PLAN_DIGEST:-}" =~ ^[0-9a-f]{64}$ && -f "$plan_file" ]]
  [[ "$context_digest" == "${EXPECTED_CONTEXT_DIGEST:?Missing plan context digest}" ]] || {
    echo 'Plan context differs from the current run, target, backend or tools.' >&2
    exit 1
  }
  printf '%s  %s\n' "$EXPECTED_PLAN_DIGEST" "$plan_file" | sha256sum --check --strict
fi

terraform -chdir="$terraform_root" init -reconfigure -input=false -lockfile=readonly -no-color \
  -backend-config="storage_account_name=$STATE_ACCOUNT" \
  -backend-config="container_name=$STATE_CONTAINER" \
  -backend-config="key=$state_key"

# Keep broad Terraform operation output off Azure Pipelines logs. The private
# review artifact for a successful plan still requires restricted reader access.
operation_log=$(mktemp)
trap 'rm -f -- "$operation_log"' EXIT
if [[ "$operation" == plan ]]; then
  : "${TF_VAR_ssh_public_key:?Missing tfSshPublicKey}"
  : "${TF_VAR_admin_object_id:?Missing tfAdminObjectId}"
  : "${TF_VAR_admin_upn:?Missing tfAdminUpn}"
  : "${TF_VAR_client_cidr:?Missing tfClientCidr}"
  mkdir -p "$PLAN_DIR"
  if ! terraform -chdir="$terraform_root" plan -input=false -no-color -lock-timeout=5m \
    -var-file="$environment.tfvars" -var="environment=$environment" -out="$plan_file" > "$operation_log" 2>&1; then
    echo 'Terraform plan failed. Reproduce with a restricted diagnostic session.' >&2
    exit 1
  fi
  terraform -chdir="$terraform_root" show -no-color "$plan_file" > "$PLAN_DIR/review.txt"
  plan_digest=$(sha256sum "$plan_file" | cut -d ' ' -f 1)
  printf '##vso[task.setvariable variable=planDigest;isOutput=true]%s\n' "$plan_digest"
  printf '##vso[task.setvariable variable=contextDigest;isOutput=true]%s\n' "$context_digest"
else
  if ! terraform -chdir="$terraform_root" apply -input=false -no-color -lock-timeout=5m \
    "$plan_file" > "$operation_log" 2>&1; then
    echo 'Terraform apply failed. Check the state with a restricted identity, then create a fresh reviewed plan.' >&2
    exit 1
  fi
  echo 'Terraform applied the verified saved plan.'
fi
