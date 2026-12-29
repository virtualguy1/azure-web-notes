terraform {
  required_providers {
    azurerm = { source = "hashicorp/azurerm", version = ">= 4.50" }
  }
}
variable "group" { type = string }
variable "location" { type = string }
variable "client_cidr" { type = string }
locals {
  prefixes = { edge = "10.42.0.0/24", web = "10.42.1.0/24", api = "10.42.2.0/24", data = "10.42.3.0/24", AzureBastionSubnet = "10.42.4.0/26" }
  rules = {
    edge = { client = [100, var.client_cidr, "80"], control = [110, "GatewayManager", "65200-65535"], platform = [120, "AzureLoadBalancer", "*"] }
    web  = { http = [100, local.prefixes.edge, "80"], admin = [110, local.prefixes.AzureBastionSubnet, "22"] }
    api  = { http = [100, local.prefixes.web, "8080"], admin = [110, local.prefixes.AzureBastionSubnet, "22"], probe = [120, "AzureLoadBalancer", "8080"] }
    data = { db = [100, local.prefixes.api, "5432"], vault = [110, local.prefixes.api, "443"] }
  }
}
resource "azurerm_virtual_network" "lab" {
  name                = "nextops"
  resource_group_name = var.group
  location            = var.location
  address_space       = ["10.42.0.0/16"]
}
resource "azurerm_subnet" "tier" {
  for_each                          = local.prefixes
  name                              = each.key
  resource_group_name               = var.group
  virtual_network_name              = azurerm_virtual_network.lab.name
  address_prefixes                  = [each.value]
  default_outbound_access_enabled   = !contains(["web", "api"], each.key)
  private_endpoint_network_policies = each.key == "data" ? "NetworkSecurityGroupEnabled" : "Disabled"
}
resource "azurerm_network_security_group" "tier" {
  for_each            = local.rules
  name                = "nsg-${each.key}"
  location            = var.location
  resource_group_name = var.group
  dynamic "security_rule" {
    for_each = each.value
    content {
      name                       = security_rule.key
      priority                   = security_rule.value[0]
      direction                  = "Inbound"
      access                     = "Allow"
      protocol                   = security_rule.key == "platform" ? "*" : "Tcp"
      source_address_prefix      = security_rule.value[1]
      source_port_range          = "*"
      destination_address_prefix = "*"
      destination_port_range     = security_rule.value[2]
    }
  }
  security_rule {
    name                       = "deny-other-ingress"
    priority                   = 4000
    direction                  = "Inbound"
    access                     = "Deny"
    protocol                   = "*"
    source_address_prefix      = "*"
    source_port_range          = "*"
    destination_address_prefix = "*"
    destination_port_range     = "*"
  }
}
resource "azurerm_subnet_network_security_group_association" "nsg" {
  for_each                  = local.rules
  subnet_id                 = azurerm_subnet.tier[each.key].id
  network_security_group_id = azurerm_network_security_group.tier[each.key].id
}
resource "azurerm_public_ip" "service" {
  for_each            = toset(["nat", "bastion"])
  name                = "pip-${each.key}"
  resource_group_name = var.group
  location            = var.location
  allocation_method   = "Static"
  sku                 = "Standard"
}
resource "azurerm_nat_gateway" "egress" {
  name                = "egress"
  resource_group_name = var.group
  location            = var.location
  sku_name            = "Standard"
}
resource "azurerm_nat_gateway_public_ip_association" "nat" {
  nat_gateway_id       = azurerm_nat_gateway.egress.id
  public_ip_address_id = azurerm_public_ip.service["nat"].id
}
resource "azurerm_subnet_nat_gateway_association" "egress" {
  for_each       = toset(["web", "api"])
  subnet_id      = azurerm_subnet.tier[each.key].id
  nat_gateway_id = azurerm_nat_gateway.egress.id
  depends_on     = [azurerm_nat_gateway_public_ip_association.nat]
}
resource "azurerm_bastion_host" "admin" {
  name                = "nextops-bastion"
  location            = var.location
  resource_group_name = var.group
  sku                 = "Standard"
  tunneling_enabled   = true
  ip_configuration {
    name                 = "access"
    subnet_id            = azurerm_subnet.tier["AzureBastionSubnet"].id
    public_ip_address_id = azurerm_public_ip.service["bastion"].id
  }
}
output "subnets" { value = { for key, s in azurerm_subnet.tier : key => s.id } }
output "id" { value = azurerm_virtual_network.lab.id }
