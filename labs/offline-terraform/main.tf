terraform {
  required_version = ">= 1.5"
}

resource "terraform_data" "practice" {
  input = "study"
}
