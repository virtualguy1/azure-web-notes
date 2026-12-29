resource "azurerm_postgresql_flexible_server" "db" {
  name                          = local.slug
  resource_group_name           = local.rg
  location                      = var.location
  version                       = "16"
  sku_name                      = "B_Standard_B1ms"
  storage_mb                    = 32768
  backup_retention_days         = 7
  public_network_access_enabled = false
  authentication {
    active_directory_auth_enabled = true
    password_auth_enabled         = false
    tenant_id                     = local.tenant
  }
}
resource "azurerm_postgresql_flexible_server_active_directory_administrator" "operator" {
  server_name         = azurerm_postgresql_flexible_server.db.name
  resource_group_name = local.rg
  tenant_id           = local.tenant
  object_id           = var.admin_object_id
  principal_type      = "User"
  principal_name      = var.admin_upn
}
resource "azurerm_key_vault" "ops" {
  name                          = "kv-${local.slug}"
  location                      = var.location
  resource_group_name           = local.rg
  tenant_id                     = local.tenant
  sku_name                      = "standard"
  rbac_authorization_enabled    = true
  purge_protection_enabled      = true
  soft_delete_retention_days    = 7
  public_network_access_enabled = false
}
locals {
  services = {
    pg = { id = azurerm_postgresql_flexible_server.db.id, zone = "privatelink.postgres.database.azure.com", sub = "postgresqlServer" }
    kv = { id = azurerm_key_vault.ops.id, zone = "privatelink.vaultcore.azure.net", sub = "vault" }
  }
}
resource "azurerm_private_dns_zone" "service" {
  for_each            = local.services
  name                = each.value.zone
  resource_group_name = local.rg
}
resource "azurerm_private_dns_zone_virtual_network_link" "lab" {
  for_each              = local.services
  name                  = "lab"
  resource_group_name   = local.rg
  private_dns_zone_name = azurerm_private_dns_zone.service[each.key].name
  virtual_network_id    = module.network.id
}
resource "azurerm_private_endpoint" "service" {
  for_each            = local.services
  name                = "pe-${each.key}"
  location            = var.location
  resource_group_name = local.rg
  subnet_id           = module.network.subnets["data"]
  private_service_connection {
    name                           = "connect-${each.key}"
    private_connection_resource_id = each.value.id
    subresource_names              = [each.value.sub]
    is_manual_connection           = false
  }
  private_dns_zone_group {
    name                 = "default"
    private_dns_zone_ids = [azurerm_private_dns_zone.service[each.key].id]
  }
}
