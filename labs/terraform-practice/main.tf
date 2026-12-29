terraform {
  required_version = ">= 1.6.0"
}

module "inventory" {
  source = "./modules/inventory"

  environment = var.environment
  owner       = var.owner
  tag_overrides = {
    dev  = { cost_center = "training" }
    prod = { cost_center = "operations" }
  }
  networks = {
    hub = {
      subnets = {
        app = {
          cidr = "10.10.1.0/24"
        }
        experimental = {
          cidr    = "10.10.2.0/24"
          enabled = var.enable_experimental
        }
      }
    }
    spoke = {
      subnets = {
        app = {
          cidr = "10.11.1.0/24"
          tier = "private"
        }
      }
    }
  }
}

variable "environment" {
  type    = string
  default = "dev"

  validation {
    condition     = contains(["dev", "qa", "prod"], var.environment)
    error_message = "Choose dev, qa, or prod."
  }
}

variable "owner" {
  type     = string
  default  = ""
  nullable = true
}

variable "enable_experimental" {
  type    = bool
  default = false
}

output "subnets" {
  value = module.inventory.subnets
}

output "tags" {
  value = module.inventory.tags
}

output "recorded_cidrs" {
  value = module.inventory.recorded_cidrs
}
