resource "azurerm_public_ip" "edge" {
  name                = "pip-edge"
  location            = var.location
  resource_group_name = local.rg
  sku                 = "Standard"
  allocation_method   = "Static"
}
resource "azurerm_application_gateway" "edge" {
  name                = "edge"
  location            = var.location
  resource_group_name = local.rg
  sku {
    name     = "Standard_v2"
    tier     = "Standard_v2"
    capacity = 1
  }
  gateway_ip_configuration {
    name      = "edge"
    subnet_id = module.network.subnets["edge"]
  }
  frontend_ip_configuration {
    name                 = "entry"
    public_ip_address_id = azurerm_public_ip.edge.id
  }
  frontend_port {
    name = "http"
    port = 80
  }
  backend_address_pool {
    name         = "web"
    ip_addresses = [module.node["web"].ip]
  }
  backend_http_settings {
    name                  = "web"
    cookie_based_affinity = "Disabled"
    protocol              = "Http"
    port                  = 80
    request_timeout       = 25
  }
  http_listener {
    name                           = "demo"
    frontend_ip_configuration_name = "entry"
    frontend_port_name             = "http"
    protocol                       = "Http"
  }
  request_routing_rule {
    name                       = "dashboard"
    rule_type                  = "Basic"
    priority                   = 100
    http_listener_name         = "demo"
    backend_address_pool_name  = "web"
    backend_http_settings_name = "web"
  }
}
resource "azurerm_lb" "api" {
  name                = "api"
  resource_group_name = local.rg
  location            = var.location
  sku                 = "Standard"
  frontend_ip_configuration {
    name                          = "api"
    subnet_id                     = module.network.subnets["api"]
    private_ip_address_allocation = "Static"
    private_ip_address            = "10.42.2.10"
  }
}
resource "azurerm_lb_backend_address_pool" "api" {
  name            = "targets"
  loadbalancer_id = azurerm_lb.api.id
}
resource "azurerm_network_interface_backend_address_pool_association" "api" {
  for_each                = toset(["api1", "api2"])
  network_interface_id    = module.node[each.key].nic
  ip_configuration_name   = "private"
  backend_address_pool_id = azurerm_lb_backend_address_pool.api.id
}
resource "azurerm_lb_probe" "api" {
  loadbalancer_id = azurerm_lb.api.id
  name            = "process-health"
  protocol        = "Http"
  request_path    = "/health"
  port            = 8080
}
resource "azurerm_lb_rule" "http" {
  name                           = "api-http"
  loadbalancer_id                = azurerm_lb.api.id
  frontend_ip_configuration_name = "api"
  backend_address_pool_ids       = [azurerm_lb_backend_address_pool.api.id]
  probe_id                       = azurerm_lb_probe.api.id
  frontend_port                  = 8080
  backend_port                   = 8080
  protocol                       = "Tcp"
}
