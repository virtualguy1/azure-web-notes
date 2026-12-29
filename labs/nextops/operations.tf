resource "azurerm_log_analytics_workspace" "ops" {
  name                = "logs-${local.slug}"
  location            = var.location
  resource_group_name = local.rg
  sku                 = "PerGB2018"
  retention_in_days   = 30
}
resource "azurerm_monitor_diagnostic_setting" "edge" {
  name                       = "gateway-requests"
  target_resource_id         = azurerm_application_gateway.edge.id
  log_analytics_workspace_id = azurerm_log_analytics_workspace.ops.id
  enabled_log { category = "ApplicationGatewayAccessLog" }
}
resource "azurerm_monitor_metric_alert" "api" {
  name                = "api-health"
  resource_group_name = local.rg
  scopes              = [azurerm_lb.api.id]
  description         = "Backend probe availability has fallen below the lab target."
  severity            = 2
  criteria {
    metric_namespace = "Microsoft.Network/loadBalancers"
    metric_name      = "DipAvailability"
    aggregation      = "Average"
    operator         = "LessThan"
    threshold        = 90
  }
  depends_on = [azurerm_lb_rule.http]
}
resource "azurerm_recovery_services_vault" "vm" {
  count               = var.backup_vms ? 1 : 0
  name                = "backup-${local.slug}"
  resource_group_name = local.rg
  location            = var.location
  sku                 = "Standard"
  storage_mode_type   = "LocallyRedundant"
}
resource "azurerm_backup_policy_vm" "daily" {
  count               = var.backup_vms ? 1 : 0
  name                = "daily-vm"
  resource_group_name = local.rg
  recovery_vault_name = azurerm_recovery_services_vault.vm[0].name
  policy_type         = "V2"
  backup {
    frequency = "Daily"
    time      = "23:00"
  }
  retention_daily { count = 7 }
}
resource "azurerm_backup_protected_vm" "web" {
  count               = var.backup_vms ? 1 : 0
  resource_group_name = local.rg
  recovery_vault_name = azurerm_recovery_services_vault.vm[0].name
  source_vm_id        = module.node["web"].id
  backup_policy_id    = azurerm_backup_policy_vm.daily[0].id
}
