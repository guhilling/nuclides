terraform {
  required_version = ">= 1.10"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.70"
    }
  }

  # The state bucket is created once by hand (../README.md) and adopted into this root by state.tf.
  # S3 locks the state itself (OpenTofu 1.10), so there is no DynamoDB table.
  backend "s3" {
    bucket       = "nuclides-tofu-state"
    key          = "bootstrap/terraform.tfstate"
    region       = "eu-central-1"
    encrypt      = true
    use_lockfile = true
  }
}

provider "aws" {
  region = "eu-central-1"

  default_tags {
    tags = local.tags
  }
}
