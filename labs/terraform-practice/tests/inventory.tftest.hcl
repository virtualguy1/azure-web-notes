run "default_inventory" {
  command = plan

  assert {
    condition     = toset(keys(output.subnets)) == toset(["hub/app", "spoke/app"])
    error_message = "The two enabled subnets must have distinct compound keys."
  }

  assert {
    condition     = output.tags.owner == "platform" && output.tags.cost_center == "training" && output.tags.managed_by == "terraform"
    error_message = "The empty owner must fall back, and dev tags must override just the cost center."
  }

  assert {
    condition     = output.subnets["hub/app"].tier == "internal" && output.subnets["spoke/app"].review_level == "restricted"
    error_message = "The default tier and the classification of an explicitly private subnet are incorrect."
  }
}

run "qa_defaults" {
  command = plan

  variables {
    environment = "qa"
    owner       = null
  }

  assert {
    condition     = output.tags.cost_center == "shared" && output.tags.owner == "platform"
    error_message = "QA has no override map, and a null owner must use the fallback."
  }
}

run "production_inventory" {
  command = apply

  variables {
    environment         = "prod"
    owner               = "networking"
    enable_experimental = true
  }

  assert {
    condition     = output.tags.owner == "networking" && output.tags.cost_center == "operations"
    error_message = "Production must use the requested owner and its cost center override."
  }

  assert {
    condition     = output.subnets["hub/app"].tier == "private" && output.subnets["hub/experimental"].review_level == "restricted"
    error_message = "Production must use the private fallback and include the enabled experimental subnet."
  }

  assert {
    condition     = output.recorded_cidrs["hub/experimental"] == "10.10.2.0/24"
    error_message = "The apply must record the experimental subnet CIDR under its compound key."
  }
}

run "reject_unknown_environment" {
  command = plan

  variables {
    environment = "staging"
  }

  expect_failures = [var.environment]
}
