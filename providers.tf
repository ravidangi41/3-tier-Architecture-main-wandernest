provider "aws" {
  region = var.region

  default_tags {
    tags = {
      Project     = var.namespace
      ManagedBy   = "Terraform"
      Environment = "learning"
    }
  }
}
