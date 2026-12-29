# Terraform practice without Azure

Use Terraform 1.6 or later for the module and tests. The full set of drills was verified on Terraform 1.17.3. This project uses local state and the built-in `terraform_data` resource. It needs no Azure credentials, provider download, or cloud resources. Run the drills in scratch copies so their state and configuration edits stay with each exercise. The shell examples work in Bash and Zsh.

## Run the module and its tests

From `azure-study-guide`:

```sh
tf_practice_source="$PWD/labs/terraform-practice"
practice_dir=$(mktemp -d)
cp -R "$tf_practice_source/." "$practice_dir/"
cd "$practice_dir"
terraform init -input=false
terraform fmt -check -recursive
terraform validate
terraform test
```

The four tests cover default and overridden inputs, missing overrides, a rejected environment, and values recorded by a local apply. Test state is independent of the working directory's ordinary state. Read `tests/inventory.tftest.hcl` and predict which runs can inspect `recorded_cidrs` before you run them.

Review and apply a saved plan for the default inputs:

```sh
terraform plan -out=tfplan
terraform show tfplan
terraform apply tfplan
terraform state list
terraform output
terraform plan -detailed-exitcode
```

The first plan adds `module.inventory.terraform_data.subnet["hub/app"]` and `module.inventory.terraform_data.subnet["spoke/app"]`. The last plan exits with 0 for no changes. Exit 1 means an error, and exit 2 means a successful plan with changes.

Use `terraform console` to compare `merge({owner = "platform"}, {owner = "app"})`, `lookup({}, "owner", "platform")`, `try({}.owner, "platform")`, and `coalesce("", "platform")`. Try `zipmap(["owner", "tier"], ["ops", "internal"])`. Exit with `exit`. In `modules/inventory/main.tf`, trace the two nested loops, their filter, the flattening step, and the final map. Predict which key a plan with `-var=enable_experimental=true` adds.

## Import by configuration and from the CLI

Use a fresh scratch directory for each method. The built-in provider accepts a lab ID and stores it locally, so this drill exercises the address binding without Azure. An Azure provider uses its own resource ID format and reads the actual object.

```sh
import_dir=$(mktemp -d)
cd "$import_dir"
cat > main.tf <<'HCL'
resource "terraform_data" "adopted" {}

import {
  to = terraform_data.adopted
  id = "lab-config-001"
}
HCL
terraform init -input=false
terraform plan -out=tfplan
terraform show tfplan
terraform apply tfplan
terraform state show terraform_data.adopted
terraform plan -detailed-exitcode
```

Expect one import and no creates, updates, or deletes. The last plan exits with 0.

```sh
cli_import_dir=$(mktemp -d)
cd "$cli_import_dir"
cat > main.tf <<'HCL'
resource "terraform_data" "adopted" {
  for_each = toset(["legacy"])
}
HCL
terraform init -input=false
terraform import 'terraform_data.adopted["legacy"]' lab-cli-001
terraform state show 'terraform_data.adopted["legacy"]'
terraform plan -detailed-exitcode
```

The CLI writes the binding immediately. Single quotes protect the HCL instance address from the shell. The last plan exits with 0. In a real import, compare the next plan with your adoption intent and reconcile any proposed changes before applying them.

## Recover a local state snapshot

Start with the applied module from the first exercise, or repeat its setup in a fresh copy. Practice only against the local backend in this scratch copy.

```sh
cd "$practice_dir"
terraform workspace show
terraform state pull > recovered.tfstate
terraform state list
mv terraform.tfstate missing.tfstate
terraform plan
terraform state push recovered.tfstate
terraform state list
terraform plan -detailed-exitcode
```

In `default`, the state is stored at `terraform.tfstate`. The first plan tries to add the two records because the current state is missing. The final plan exits with 0. Keep the original snapshot until you have verified the recovery. For a shared backend, pause writes, identify the exact state key and workspace, and use the approved backend recovery process. Verify the snapshot's lineage, serial, and resource bindings before any write, and compare against actual inventory afterward.

## Move an address with its state

Start in the scratch module directory with the default inputs applied. Edit `modules/inventory/main.tf` to rename the resource label `"subnet"` to `"record"` and update `recorded_cidrs` to refer to `terraform_data.record`. Run a plan and spot why both old addresses are scheduled for deletion. Leave that first plan unapplied.

Add this block to the same child module file:

```hcl
moved {
  from = terraform_data.subnet
  to   = terraform_data.record
}
```

```sh
terraform fmt -recursive
terraform plan -out=tfplan
terraform show tfplan
terraform apply tfplan
terraform state list
terraform plan -detailed-exitcode
```

Expect two address moves and zero creates, updates, or deletes. Both compound keys are preserved. A `moved` block travels with the code so each environment can migrate on its own run. For comparison, in a second scratch copy with the same original state applied and the rename made, omit the block and run the imperative equivalent, `terraform state mv 'module.inventory.terraform_data.subnet' 'module.inventory.terraform_data.record'`. Verify with `terraform state list` and a fresh plan.

## Predict lifecycle changes

Use a fresh scratch directory. Create this `main.tf`:

```hcl
variable "revision" {
  type    = number
  default = 1
}

resource "terraform_data" "protected" {
  triggers_replace = var.revision

  lifecycle {
    prevent_destroy = true
  }
}
```

```sh
terraform init -input=false
terraform plan -out=tfplan
terraform apply tfplan
terraform plan -var=revision=2
terraform plan -destroy
```

Both final commands fail with a prevented-destruction error. In this disposable copy, replace `prevent_destroy = true` with `create_before_destroy = true`, then plan again with `-var=revision=2`. Expect a create-then-destroy replacement. Remove the resource block from the file and review the next plan to see a plain destroy. Restore the block before trying any other changes.

## Compare workspaces and explicit inputs

Use the module in a scratch copy where the default state has been applied. Leave the default workspace's resources in place while you compare.

```sh
cd "$practice_dir"
terraform workspace list
terraform workspace new qa-study
terraform plan -var=environment=qa -out=tfplan
terraform apply tfplan
terraform output tags
terraform workspace select default
terraform output tags
terraform workspace select qa-study
terraform destroy -var=environment=qa
terraform workspace select default
terraform workspace delete qa-study
```

The new workspace starts with empty state. `terraform workspace new qa-study` selects a state instance, while `-var=environment=qa` sets the input. The QA output reports `environment = "qa"` and `cost_center = "shared"`. After switching back, dev state still reports `environment = "dev"` and `cost_center = "training"`. Confirm the QA destroy prompt when you are ready to remove the scratch records.

For environments with distinct permissions, design small dev and prod root modules that both call `modules/inventory`, each with its own inputs, state location, and runner identity. Azure deployments also require distinct resource naming where Azure scopes would otherwise collide.

## Diagnose a plan before changing state

- **Unexpected creates after switching workspace:** check `terraform workspace show`, the working directory, the configured backend/key, and `terraform state list`. Select the intended context and rerun the plan.
- **Unexpected delete and create after a refactor:** compare addresses with `terraform state list` and use `terraform state show 'module.inventory.terraform_data.subnet["hub/app"]'` to inspect a specific original binding. Record the move and replan.
- **Plan cannot initialize a configured backend:** `terraform init -backend=false` installs dependencies for validation. Initialize the real backend with plain `terraform init` and the required backend settings before planning.
- **Object changed outside Terraform:** review `terraform plan -refresh-only` to see state and output reconciliation. Check a subsequent normal plan against the intended configuration. Resolve overlapping ownership before writing state.

[Terraform testing](https://developer.hashicorp.com/terraform/language/tests) · [Import](https://developer.hashicorp.com/terraform/language/import) · [State push](https://developer.hashicorp.com/terraform/cli/commands/state/push) · [Refactoring](https://developer.hashicorp.com/terraform/language/modules/develop/refactoring) · [Lifecycle](https://developer.hashicorp.com/terraform/language/meta-arguments/lifecycle) · [CLI workspaces](https://developer.hashicorp.com/terraform/cli/workspaces)
