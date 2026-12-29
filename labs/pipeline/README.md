# NextOps Terraform pipeline

Create an Azure DevOps Services YAML pipeline from `labs/pipeline/azure-pipelines.yml` in the study-guide repository for manually queued validation, planning and deployment. Create a second pipeline from `labs/pipeline/validate.yml` for Azure Repos branch-policy build validation and eligible pushes to `main`. Both start at the repository root and run Terraform in `labs/nextops/`. A manually queued `plan` or `apply` selects one of `dev`, `qa` or `prod` and reads its `<environment>.tfvars`. An `apply` run produces its own review plan before waiting for approval.

## Prerequisites

1. Use a private Azure DevOps Services project and a dedicated lab Azure subscription. Keep real workloads, data and credentials outside it. The same configuration can target separate subscriptions for each environment. Give `prod` a dedicated subscription if dev and QA share one. All three profiles run the synthetic teaching workload. See the [NextOps lab](../nextops/README.md) for the app, verification and cleanup steps.
2. Confirm the hosted Ubuntu 24.04 x64 pool has Azure CLI, Bash, Docker, `curl`, `unzip`, `jq`, GNU coreutils and Python 3. The hosted job needs HTTPS access to tool releases, the Terraform provider registry, GHCR, Azure DevOps and the Azure endpoints. If the state account requires private connectivity, use a trusted, isolated, ephemeral self-hosted pool with reachable storage and correct private DNS. Keep untrusted PR validation on a separate pool without private network access.
3. Generate and review the provider lock file before enabling build validation. From the repository root, use the same pinned Terraform CLI version as the pipeline and commit `.terraform.lock.hcl` with the reviewed AzureRM selection. If an ignore rule hides the file, narrow the rule for this root or explicitly add the reviewed file. CI uses `-lockfile=readonly` and does not update dependencies.

```bash
terraform -chdir=labs/nextops init -backend=false -input=false
terraform -chdir=labs/nextops providers lock -platform=linux_amd64
```

## State, federated identities and Azure access

1. Create the state storage separately from NextOps. For each environment use a different private blob container or storage account. Blob names are `nextops-dev.tfstate`, `nextops-qa.tfstate` and `nextops-prod.tfstate`. The pipeline configures the existing partial `azurerm` backend with storage account, container and key at init. Require HTTPS and Entra Blob authentication, disable shared-key access where supported, and enable appropriate state versioning and recovery. Set network restrictions suited to the selected pool. Avoid opening a private account to broad address ranges to make an agent work.
2. For each environment, create separate Entra applications or user-assigned managed identities for Plan and Apply. In **Project settings → Service connections**, create two Azure Resource Manager workload identity federation connections with the names below. In manual setup, copy the generated issuer, subject and audience from Azure DevOps into a federated credential on the correct identity. Use the identity client ID in the connection, and assign Azure RBAC roles to the identity's principal. Verify and save each connection. People who perform these steps need service connection creation rights, the ability to add federated credentials to the chosen Entra identity and Azure role assignment rights at the intended scopes. An administrator with existing rights can do the bootstrap without delegating those rights to the pipeline.
3. Grant each identity **Storage Blob Data Contributor** at its own state-container scope for Blob and lease operations. The plan identity also needs Azure resource read access. Azure **Reader** on the dedicated lab subscription is the starting point for this configuration. The apply identity needs resource management rights. This root creates its resource group, so use a dedicated lab subscription and grant **Contributor** there, or have an administrator precreate and import the resource group into state and grant a narrower role over the managed scope. Pre-register the resource providers required by the root, including `Microsoft.Network`, `Microsoft.Compute`, `Microsoft.ManagedIdentity`, `Microsoft.DBforPostgreSQL`, `Microsoft.KeyVault`, `Microsoft.OperationalInsights` and `Microsoft.Insights`. Register `Microsoft.RecoveryServices` if you enable VM backup. Keep Azure RBAC assignment rights with the administrator unless the reviewed Terraform explicitly requires them. Separate the backend account's management scope from the lab deployment scope where possible.
4. Use Microsoft Entra issuer connections. The Azure DevOps issuer is deprecated as of July 1, 2026 and is scheduled to retire on July 1, 2027 for eligible public Azure single-tenant app or managed identity connections. Convert legacy connections and verify the new federated trust or have the identity owner update its credential when prompted. The retirement notice excludes multitenant app connections. [Manual WIF setup](https://learn.microsoft.com/en-us/azure/devops/pipelines/release/configure-workload-identity) · [Issuer retirement](https://learn.microsoft.com/en-us/azure/devops/release-notes/roadmap/wif-azdo-issuer-retirement) · [Conversion guide](https://learn.microsoft.com/en-us/azure/devops/pipelines/release/convert-service-connections?view=azure-devops)

## Azure DevOps resources

Create these resources in the project, and authorize the single trusted YAML pipeline on each. Keep **Grant access permission to all pipelines** off. Manage pipeline, connection and environment edits through separately controlled permissions. Give reviewers only the access needed for pipeline runs, artifacts and approvals.

| Environment | Library variable group | Plan connection | Apply connection | Azure Pipelines environment |
| --- | --- | --- | --- | --- |
| dev | `nextops-dev-config` | `nextops-dev-plan-wif` | `nextops-dev-apply-wif` | `nextops-dev` |
| qa | `nextops-qa-config` | `nextops-qa-plan-wif` | `nextops-qa-apply-wif` | `nextops-qa` |
| prod | `nextops-prod-config` | `nextops-prod-plan-wif` | `nextops-prod-apply-wif` | `nextops-prod` |

| Group variable | Value |
| --- | --- |
| `tfStateAccount` | Storage account name for the environment. |
| `tfStateContainer` | Environment-specific state container. |
| `tfTargetSubscription` | Target Azure subscription ID, used to verify the service connection context. |
| `tfSshPublicKey` | The full disposable RSA **public** SSH key on one line. Keep the private key locally. |
| `tfAdminObjectId` | Object ID of the lab PostgreSQL Entra admin in the target tenant. |
| `tfAdminUpn` | UPN of that user, which can be marked secret to limit incidental disclosure. |
| `tfClientCidr` | Approved client IPv4 egress address with `/32`, used by the edge inbound rule. |

Use **Approvals and checks** on the Apply service connections and environments before granting pipeline access. Set Branch control to `refs/heads/main`, require branch protection and fail if protection status is unknown. Apply the branch check to the Plan connections as well. On the **Apply service connection**, require an approval by an independent reviewer, disable approval of one's own run and set a finite timeout. On each environment, add the Exclusive lock check and designate environment owners. The YAML uses `runLatest` so superseded runs cannot queue a long line of applies. To enforce a required-template check, protect the governing `extends` template in a centrally governed repository and configure the **Required template** check on the Apply connections. The supplied local `extends` template provides the structure for this learner repository.

In Azure Repos, require PR review and successful Build validation on `main` and limit bypass rights. In pipeline settings, limit job authorization to the current project, enable repository protection for YAML and restrict queue-time variables. Protect edits to the variable groups and pipeline definitions, and restrict **View builds**, download access and retained-run access to trusted users. Ensure approval reviewers can read the artifact without adding broad project-wide access. The job token is mapped in the AzureCLI tasks so the provider and backend can request assertions tied to the selected connection. Authentication material stays in the task environment. If you run untrusted PR code, place deployment in a separate restricted Azure DevOps project. Give its project build identity read access to the source repository only and ensure the validation project's build identity has no deployment run or artifact access. Pipelines in the same project share a project build identity. [Approvals and checks](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/approvals) · [Pipeline permissions](https://learn.microsoft.com/en-us/azure/devops/pipelines/policies/permissions) · [Secure repository access](https://learn.microsoft.com/en-us/azure/devops/pipelines/security/secure-access-to-repos) · [AzureRM backend](https://developer.hashicorp.com/terraform/language/backend/azurerm)

## Validate, review and apply

1. Queue `validate` first. Format checks, no-backend initialization, Terraform validation, app unit tests, TFLint and Trivy run without Azure credentials. Terraform and TFLint downloads use versioned archives and pinned SHA-256 checksums. Trivy uses a pinned Linux x64 image digest. Versions are Terraform 1.14.9, TFLint 0.64.0 with the bundled Terraform recommended rules, and Trivy 0.69.3. The same static gates run for all three tfvars files.
2. Queue `plan` against `main` and `dev`. Inspect `review.txt` in the run's `nextops-dev-plan` artifact. Treat both the text and `nextops.tfplan` as sensitive. Limit who can read the run or copy artifacts, avoid log or ticket attachments and use the shortest retention that supports review and audit. The plan may contain configuration values even if Terraform masks them in text. Terraform cloud-operation output is suppressed from general logs. For diagnosis, reproduce in a restricted local session with the same source and permissions.
3. Queue `apply` against `main` only after confirming the intended environment and estimated cost. This run generates a fresh plan. When the Apply stage waits, review **that run's** plan text for the intended environment, adds, replacements and destroys before approving. Apply retrieves the current-run binary plan by name, verifies its SHA-256 and checks the saved context against the current build, source commit, target subscription, tenant, state location, Terraform version and provider lock file. It then runs `terraform apply` on that binary plan. The cloud identity comes from the separate Apply service connection. An earlier plan-only run serves as a rehearsal.
4. After approval and deployment, verify the lab from its allowed network using its smoke checks. An expired or stale plan, a changed state or a rerun after a partial apply calls for a fresh plan and review. Start a new pipeline run for a fresh copy of the plan artifact. A repeat attempt to publish the same name in the same run may conflict. If deployment partially succeeds, inspect state and Azure before continuing. [Saved plan handling](https://developer.hashicorp.com/terraform/cli/commands/plan) · [Pipeline artifacts](https://learn.microsoft.com/en-us/azure/devops/pipelines/artifacts/pipeline-artifacts)

Trivy blocks high or critical IaC findings. Fix genuine risks and rerun. For example, replace the lab's synthetic HTTP path with TLS before any real usage. If the pinned scan flags an intentional feature of the isolated synthetic lab, record the rule ID and affected resource, the synthetic-data and network restrictions, the authorizing reviewer and removal date. Implement any approved exception as a documented resource-level rule suppression in the relevant Terraform source and keep the high/critical gate active for other resources. Validate findings around unresolved parameters against the actual environment settings. The static scan uses a documentation-only `/32` in place of the actual client address. [Trivy Terraform scanning](https://trivy.dev/docs/dev/tutorials/misconfiguration/terraform/)

## Local checks and costs

From the repository root, run these static checks with Terraform 1.14.9 available on `PATH`. The full check requires registry and download access plus Docker. Bash syntax, Terraform formatting and Python tests can be run offline if their tools and source are present.

```bash
bash -n labs/pipeline/install-terraform.sh
bash -n labs/pipeline/check.sh
bash -n labs/pipeline/terraform-operation.sh
terraform -chdir=labs/nextops fmt -recursive -check
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s labs/nextops/app
TF_IN_AUTOMATION=true bash labs/pipeline/check.sh
```

Check agent parallel-job availability and charges before running the pipeline. Estimate Azure costs for the selected region and runtime before approving an apply. Application Gateway, Bastion, VMs and disks, PostgreSQL Flexible Server, NAT Gateway, public IPs, private endpoints, Azure Monitor ingestion, backups, and state storage can incur charges. VM shutdown alone leaves managed services and other resources billable. Use the NextOps cleanup procedure for your lab resources and retain the independent state backend through cleanup. [Azure Pricing Calculator](https://azure.microsoft.com/en-us/pricing/calculator/) · [Azure DevOps pricing](https://azure.microsoft.com/en-us/pricing/details/devops/azure-devops-services/) · [Application Gateway pricing](https://azure.microsoft.com/en-us/pricing/details/application-gateway/) · [Bastion pricing](https://azure.microsoft.com/en-us/pricing/details/azure-bastion/)
