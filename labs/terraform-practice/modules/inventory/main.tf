variable "environment" {
  type     = string
  nullable = false
}

variable "owner" {
  type    = string
  default = null
}

variable "tag_overrides" {
  type     = map(map(string))
  default  = {}
  nullable = false
}

variable "networks" {
  type = map(object({
    subnets = map(object({
      cidr    = string
      tier    = optional(string)
      enabled = optional(bool, true)
    }))
  }))
  nullable = false

  validation {
    condition = alltrue(flatten([
      for network_key, network in var.networks : [
        for subnet_key, subnet in network.subnets :
        !strcontains(network_key, "/") && !strcontains(subnet_key, "/") && can(cidrhost(subnet.cidr, 0))
      ]
    ]))
    error_message = "Use valid subnet CIDRs and keep '/' out of network and subnet keys."
  }
}

locals {
  default_tags     = zipmap(["cost_center", "managed_by"], ["shared", "terraform"])
  environment_tags = try(var.tag_overrides[var.environment], {})
  tags = merge(
    local.default_tags,
    local.environment_tags,
    { environment = var.environment, owner = coalesce(var.owner, "platform") },
  )
  default_tiers = { prod = "private" }
  subnet_rows = flatten([
    for network_key, network in var.networks : [
      for subnet_key, subnet in network.subnets : {
        key  = "${network_key}/${subnet_key}"
        cidr = subnet.cidr
        tier = coalesce(subnet.tier, lookup(local.default_tiers, var.environment, "internal"))
      } if subnet.enabled
    ]
  ])
  subnets = {
    for subnet in local.subnet_rows : subnet.key => {
      cidr         = subnet.cidr
      tier         = subnet.tier
      review_level = subnet.tier == "private" ? "restricted" : "standard"
    }
  }
}

resource "terraform_data" "subnet" {
  for_each = local.subnets
  input    = each.value
}

output "subnets" {
  value = local.subnets
}

output "tags" {
  value = local.tags
}

output "recorded_cidrs" {
  value = { for key, record in terraform_data.subnet : key => record.output.cidr }
}
