variable "maintainer_user" {
  description = "The IAM user who may assume the maintainer role, with 2FA."
  type        = string
  default     = "gunnar"
}

# GitHub's immutable subject (`gh api repos/guhilling/nuclides/actions/oidc/customization/sub`,
# already switched on for this repository): owner and repository with their IDs, so a deleted
# repository re-created under the same name cannot deploy.
variable "subject_prefix" {
  description = "The OIDC subject prefix of the GitHub repository whose main branch may deploy the site."
  type        = string
  default     = "repo:guhilling@2537533/nuclides@1513117485"
}
