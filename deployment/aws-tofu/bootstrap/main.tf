# The part of the infrastructure applied with the account's Admin role (hilling-it-admin, 2FA):
# what cannot be limited to this project in IAM. Everything else is in ../site, applied with the
# maintainer role this root creates. Modelled on hilling-it-website's deployment/aws-tofu, whose
# account and Route 53 zone this project shares.

data "aws_caller_identity" "current" {}

locals {
  account_id = data.aws_caller_identity.current.account_id
  project    = "nuclides"
  # The zone belongs to hilling-it-website's bootstrap root: it is looked up here, never managed.
  zone_name = "hilling.it"
  domain    = "nuclides.${local.zone_name}"

  tags = {
    project      = local.project
    "managed-by" = "opentofu"
  }

  # Names are chosen, not generated, so the policies below can name resources ../site creates.
  state_bucket = "nuclides-tofu-state"
  site_bucket  = "nuclides-site"
  # Prefix of everything else ../site creates by name: the CloudFront function.
  name_prefix = "nuclides-"
}

data "aws_route53_zone" "hilling_it" {
  name = local.zone_name
}

# How CloudFront reads the private site bucket. An origin access control cannot be limited to
# this project in IAM (it has no tags and a generated id), so it is created here, once.
resource "aws_cloudfront_origin_access_control" "site" {
  name                              = "${local.project}-site"
  description                       = "CloudFront reads the nuclides site bucket"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}
