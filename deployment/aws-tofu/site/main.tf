# The part of the infrastructure applied with the maintainer role (nuclides-maintainer, 2FA): the
# site bucket, CloudFront, the certificate and the site's DNS records. ../bootstrap creates the
# roles and the origin access control, and its outputs are read here, so names and ids are
# defined once.

data "terraform_remote_state" "bootstrap" {
  backend = "s3"
  config = {
    bucket = "nuclides-tofu-state"
    key    = "bootstrap/terraform.tfstate"
    region = "eu-central-1"
  }
}

# The state bucket's name is written out in the backend and here because neither can take it
# from anywhere else; everything else comes from bootstrap/'s outputs.
locals {
  bootstrap   = data.terraform_remote_state.bootstrap.outputs
  project     = local.bootstrap.project
  domain      = local.bootstrap.domain
  name_prefix = local.bootstrap.name_prefix

  tags = {
    project      = local.project
    "managed-by" = "opentofu"
  }
}
