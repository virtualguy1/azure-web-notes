# NextOps turbine lab

This sandbox runs an NGINX dashboard and two Python API instances. A private PostgreSQL Flexible Server holds synthetic telemetry. All three environment names are lab profiles. The one web VM, HTTP listener, small database and process-only probes are deliberate limitations. Use synthetic readings only, never credentials or real device data on the dashboard. For a real workload add end-to-end TLS, WAF, authentication, redundant web nodes, monitoring destinations, hardened images, private build agents where needed and reviewed recovery targets.

## 1. Try the contract without Azure

From the extracted pack root run `python3 -m unittest discover -s labs/nextops/app`. Four tests exercise success, health, missing route and a failed dependency. Read the gateway and load balancer probes in `traffic.tf`. The gateway checks the web root. The internal probe checks the API process. A healthy pair of probes can coexist with a broken data path.

## 2. Preflight an optional paid deployment

Use a disposable Azure subscription approved for the exercise. Application Gateway v2, Standard Bastion, NAT Gateway, public IPs, storage, VMs, PostgreSQL, logging, private endpoints and optional VM backup incur charges. Review pricing and set a budget alert first. Stop if the plan is unexpected. A budget does not cap spending. Use an unused network range, an allowed region and sufficient VM and PostgreSQL quota. This lab uses commercial Azure. Check name availability, policy and regional SKU support. Keep client access limited to your approved public IPv4 /32.

Have a platform admin register Microsoft.Network, Compute, Storage, DBforPostgreSQL, KeyVault, ManagedIdentity, OperationalInsights, Insights and RecoveryServices as applicable. Terraform does not register providers here. Use separately scoped plan and deploy identities for the pipeline. Grant resource creation and deletion only in the lab, including group provisioning, identity assignment, network joins, diagnostics and Entra admin configuration. Have the platform team provision the state container separately, require Entra data access, enable recovery and give the runner appropriate blob data rights and network access. Use separate subscriptions or access boundaries and state containers per environment. A state key alone provides no access control.

Tools include Terraform 1.9+ (match the pipeline version), Azure CLI with the Bastion extension, OpenSSH, curl, psql and current CA roots. Sign in as the intended lab administrator. Keep the example SSH private key outside the project. Use a new filename if it already exists. In Bash from `labs/nextops` run each block separately, replacing placeholders.

```bash
az login
az account set --subscription '<approved subscription>'
az account show -o table
export ARM_SUBSCRIPTION_ID=$(az account show --query id -o tsv)
export ARM_TENANT_ID=$(az account show --query tenantId -o tsv)
export ARM_USE_AZUREAD=true ARM_USE_CLI=true
export TF_VAR_admin_object_id=$(az ad signed-in-user show --query id -o tsv)
export TF_VAR_admin_upn=$(az ad signed-in-user show --query userPrincipalName -o tsv)
export TF_VAR_client_cidr='<your approved public IPv4>/32'
ssh-keygen -t rsa -b 3072 -f "$HOME/.ssh/nextops-lab"
export TF_VAR_ssh_public_key=$(cat "$HOME/.ssh/nextops-lab.pub")
terraform init -backend-config="storage_account_name=<state account>" \
  -backend-config="container_name=<dev state container>" \
  -backend-config="key=nextops-dev.tfstate"
terraform validate
terraform plan -var-file=dev.tfvars -out=tfplan
terraform show tfplan
```

Inspect all resources. Keep the reviewed provider lock file in your practice project. The pipeline README covers setup, checks, federation and approvals. Local deployment and the pipeline are alternative routes to the same dev state. Never run concurrent writers. Include backup_vms=true in the selected inputs only if you have approval for retention and cleanup. Native database backups are configured for seven days. Optional VM backup protects the web VM in a Recovery Services vault.

## 3. Deploy the reviewed plan and initialise the database

Only after approval, run `terraform apply tfplan` and inspect `terraform output`. Wait for cloud-init. Entra roles may take time to propagate. Start a Bastion tunnel to API 1 in another signed-in terminal from the initialized root.

```bash
az network bastion tunnel --name nextops-bastion \
  --resource-group "$(terraform output -raw group)" \
  --target-resource-id "$(terraform output -raw api_vm)" \
  --resource-port 22 --port 50222
```

Bastion users need Reader access on the VM, NIC and Bastion in addition to their SSH login. In a second terminal from that root, confirm the SSH fingerprint before accepting it. A trusted operator with VM Run Command rights can run `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub` through the Azure portal and compare it to the ED25519 fingerprint shown at login. Use the SSH channel to forward PostgreSQL to loopback. Keep this session open.

```bash
db=$(terraform output -raw postgres)
ssh -N -o ExitOnForwardFailure=yes -i "$HOME/.ssh/nextops-lab" \
  -L "127.0.0.1:55432:$db:5432" -p 50222 labuser@127.0.0.1
```

From the original shell connect as the configured Entra admin to the postgres database. Set PGSSLROOTCERT to your trusted CA bundle. Using both hostaddr and host keeps hostname validation while routing through the tunnel. Keep shell tracing off. The command scopes the short-lived token to psql. Grant only the API managed identity read access to telemetry. Check the role mapping before rerunning after identity replacement.

```bash
export PGSSLROOTCERT=/etc/ssl/certs/ca-certificates.crt
PGPASSWORD="$(az account get-access-token --resource-type oss-rdbms --query accessToken -o tsv)" \
psql "host=$(terraform output -raw postgres) hostaddr=127.0.0.1 port=55432 dbname=postgres sslmode=verify-full" \
  -U "$TF_VAR_admin_upn" -v reader="$(terraform output -raw reader)" \
  -v reader_oid="$(terraform output -raw reader_oid)" -f app/bootstrap.sql
curl -fsS "$(terraform output -raw dashboard)api"
```

Expect an RPM of 1800, a timestamp and an API hostname. Open the dashboard URL from the allowed address. An initial 503 before SQL bootstrap should become 200. The private Key Vault is reserved for a separate access drill. It contains no preloaded secrets. From an API VM resolve its vault.azure.net name and test the TLS path. A 403 alone does not establish correct data access. Review any proposed data role against the exact application need.

## 4. Observe, break, recover

Check Application Gateway backend health, the internal load balancer health probe metric and its metric alert. Configure an action group for delivery before relying on notifications. In the workspace query `AzureDiagnostics | where Category == "ApplicationGatewayAccessLog" | take 10` after ingestion. Confirm the actual API payload as a separate end-to-end check.

In the disposable lab use Bastion to inspect `cloud-init status --long` and `journalctl -u nextops`. Stop only the api1 service, wait for probes to converge, and verify repeated fresh requests still return the fixture from api2. Restart api1 and verify both backends recover. For a release rollback, revert the code commit, regenerate and review the plan, then deploy that plan. Inspect replacement and downtime risks before approving. For data recovery restore to an isolated server, recheck private connectivity, authentication and fixture integrity, record elapsed time and compare to target. Delete the test restore after approval.

## 5. Clean up

Close SSH and Bastion tunnels. Inventory the exact subscription, state key and group. If VM protection was enabled, review vault retention and soft-delete rules with the owner before teardown. Destroying the protected item can delete backup data under the default provider settings. Preserve required recovery points before proceeding. Retained items can block vault deletion. Never bypass retention. Use `terraform plan -destroy -var-file=dev.tfvars -out=cleanup.tfplan` only for this disposable state. Inspect `terraform show cleanup.tfplan`, and only after confirming every item belongs to the lab run `terraform apply cleanup.tfplan`. Check residual resources, restored copies, backup items, cost reports and temporary grants. Purge protection can prevent reuse of the vault name during retention. Keep shared state secure and follow your retention policy for plan files.

## References

- [Bastion native client](https://learn.microsoft.com/en-us/azure/bastion/connect-vm-native-client-linux)
- [PostgreSQL managed identity](https://learn.microsoft.com/en-us/azure/postgresql/security/security-connect-with-managed-identity)
- [Entra role mapping](https://learn.microsoft.com/en-us/azure/postgresql/security/security-manage-entra-users)
- [PostgreSQL private endpoints](https://learn.microsoft.com/en-us/azure/postgresql/flexible-server/concepts-networking-private-link)
- [AzureRM backend](https://developer.hashicorp.com/terraform/language/backend/azurerm)
