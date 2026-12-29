terraform {
  required_version = ">= 1.9, < 2.0"
  required_providers {
    azurerm = { source = "hashicorp/azurerm", version = "~> 4.50" }
  }
  backend "azurerm" {}
}
provider "azurerm" {
  features {}
  resource_provider_registrations = "none"
}
data "azurerm_client_config" "current" {}
variable "environment" {
  type = string
  validation {
    condition     = contains(["dev", "qa", "prod"], var.environment)
    error_message = "Select dev, qa or prod."
  }
}
variable "location" {
  type    = string
  default = "eastus2"
}
variable "ssh_public_key" {
  type = string
  validation {
    condition     = startswith(trimspace(var.ssh_public_key), "ssh-rsa ")
    error_message = "Use a disposable RSA public key, never a private key."
  }
}
variable "client_cidr" {
  type = string
  validation {
    condition     = can(cidrnetmask(var.client_cidr)) && endswith(var.client_cidr, "/32")
    error_message = "Use only your approved IPv4 egress address with a /32 suffix."
  }
}
variable "admin_upn" { type = string }
variable "admin_object_id" { type = string }
variable "backup_vms" {
  type    = bool
  default = false
}
locals {
  slug   = "nx-${var.environment}-${substr(sha256(data.azurerm_client_config.current.subscription_id), 0, 9)}"
  rg     = azurerm_resource_group.lab.name
  tenant = data.azurerm_client_config.current.tenant_id
  tiers  = { web = "web", api1 = "api", api2 = "api" }
}
resource "azurerm_resource_group" "lab" {
  name     = "rg-${local.slug}"
  location = var.location
  tags     = { environment = var.environment, purpose = "nextops-lab" }
}
module "network" {
  source      = "./modules/network"
  group       = local.rg
  location    = var.location
  client_cidr = var.client_cidr
}
resource "azurerm_user_assigned_identity" "reader" {
  name                = "${local.slug}-reader"
  location            = var.location
  resource_group_name = local.rg
}
module "node" {
  for_each       = local.tiers
  source         = "./modules/vm"
  group          = local.rg
  location       = var.location
  name           = each.key
  subnet         = module.network.subnets[each.value]
  identity       = each.value == "api" ? azurerm_user_assigned_identity.reader.id : null
  api            = each.value == "api"
  ssh_public_key = var.ssh_public_key
  startup = each.value == "web" ? templatefile("${path.module}/app/web.tftpl", { upstream = azurerm_lb.api.frontend_ip_configuration[0].private_ip_address }) : templatefile("${path.module}/app/api.tftpl", {
    encoded = base64encode(file("${path.module}/app/server.py"))
    host    = azurerm_postgresql_flexible_server.db.fqdn
    client  = azurerm_user_assigned_identity.reader.client_id
    reader  = azurerm_user_assigned_identity.reader.name
  })
  depends_on = [module.network]
}
output "dashboard" { value = "http://${azurerm_public_ip.edge.ip_address}/" }
output "group" { value = local.rg }
output "api_vm" { value = module.node["api1"].id }
output "postgres" { value = azurerm_postgresql_flexible_server.db.fqdn }
output "reader_oid" { value = azurerm_user_assigned_identity.reader.principal_id }
output "workspace" { value = azurerm_log_analytics_workspace.ops.workspace_id }
output "vault" { value = azurerm_key_vault.ops.name }

output "reader" { value = azurerm_user_assigned_identity.reader.name }
