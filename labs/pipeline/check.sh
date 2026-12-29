#!/usr/bin/env bash
set -euo pipefail

terraform_root=labs/nextops
lock_file="$terraform_root/.terraform.lock.hcl"
if [[ ! -s "$lock_file" ]]; then
  echo "Commit $lock_file before using this pipeline. See the pipeline README." >&2
  exit 1
fi

terraform -chdir="$terraform_root" fmt -check -recursive
terraform -chdir="$terraform_root" init -backend=false -input=false -lockfile=readonly -no-color
terraform -chdir="$terraform_root" validate -no-color
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s "$terraform_root/app"

lint_dir=$(mktemp -d)
trap 'rm -rf -- "$lint_dir"' EXIT
lint_url=https://github.com/terraform-linters/tflint/releases/download/v0.64.0/tflint_linux_amd64.zip
curl --fail --silent --show-error --location --retry 3 --output "$lint_dir/tflint.zip" "$lint_url"
printf '%s  %s\n' cca9d13e2e1d7a2c627af60ff899a3c9b74212899416aeb96ec764d2ef954537 "$lint_dir/tflint.zip" | sha256sum --check --strict
unzip -q "$lint_dir/tflint.zip" tflint -d "$lint_dir"
# Use a documentation address for the validated /32 input in static checks.
printf 'client_cidr = "192.0.2.10/32"\n' > "$lint_dir/pipeline.tfvars"
for environment in dev qa prod; do
  "$lint_dir/tflint" --chdir="$terraform_root" --config="$(pwd)/labs/pipeline/tflint.hcl" \
    --var-file="$environment.tfvars" --var-file="$lint_dir/pipeline.tfvars" --minimum-failure-severity=warning
  docker run --rm --volume "$(pwd)/$terraform_root:/tf:ro" \
    --volume "$lint_dir/pipeline.tfvars:/inputs/pipeline.tfvars:ro" \
    ghcr.io/aquasecurity/trivy:0.69.3@sha256:7228e304ae0f610a1fad937baa463598cadac0c2ac4027cc68f3a8b997115689 \
    config --severity HIGH,CRITICAL --exit-code 1 --tf-vars="/tf/$environment.tfvars,/inputs/pipeline.tfvars" /tf
done
