terraform {
  required_providers {
    azurerm = { source = "hashicorp/azurerm", version = ">= 4.50" }
  }
}
variable "name" { type = string }
variable "group" { type = string }
variable "location" { type = string }
variable "subnet" { type = string }
variable "ssh_public_key" { type = string }
variable "api" { type = bool }
variable "identity" { type = string }
variable "startup" { type = string }
resource "azurerm_network_interface" "nic" {
  name                = "nic-${var.name}"
  location            = var.location
  resource_group_name = var.group
  ip_configuration {
    name                          = "private"
    subnet_id                     = var.subnet
    private_ip_address_allocation = "Dynamic"
  }
}
resource "azurerm_linux_virtual_machine" "vm" {
  name                            = var.name
  resource_group_name             = var.group
  location                        = var.location
  size                            = "Standard_B2s"
  admin_username                  = "labuser"
  network_interface_ids           = [azurerm_network_interface.nic.id]
  disable_password_authentication = true
  admin_ssh_key {
    username   = "labuser"
    public_key = trimspace(var.ssh_public_key)
  }
  os_disk {
    caching              = "ReadWrite"
    storage_account_type = "StandardSSD_LRS"
  }
  source_image_reference {
    publisher = "Canonical"
    offer     = "ubuntu-24_04-lts"
    sku       = "server"
    version   = "latest"
  }
  dynamic "identity" {
    for_each = var.api ? [1] : []
    content {
      type         = "UserAssigned"
      identity_ids = [var.identity]
    }
  }
  custom_data = base64encode(var.startup)
}
output "id" { value = azurerm_linux_virtual_machine.vm.id }
output "nic" { value = azurerm_network_interface.nic.id }
output "ip" { value = azurerm_network_interface.nic.private_ip_address }
