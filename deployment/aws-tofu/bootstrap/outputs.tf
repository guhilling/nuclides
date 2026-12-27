# Read by ../site through its remote state, so names and ids are defined once, here.

output "project" {
  description = "The project tag; the maintainer role may change only what carries it."
  value       = local.project
}

output "domain" {
  value = local.domain
}

output "zone_id" {
  description = "hilling.it's zone, owned by hilling-it-website."
  value       = data.aws_route53_zone.hilling_it.zone_id
}

output "origin_access_control_id" {
  value = aws_cloudfront_origin_access_control.site.id
}

output "site_bucket" {
  value = local.site_bucket
}

output "logs_bucket" {
  value = local.logs_bucket
}

output "logs_reader_arn" {
  description = "Who fetches the access logs for the monitoring server."
  value       = local.logs_reader_arn
}

output "name_prefix" {
  value = local.name_prefix
}

output "maintainer_role_arn" {
  description = "For the nuclides-maintainer profile in ~/.aws/config (../README.md)."
  value       = aws_iam_role.maintainer.arn
}

output "deploy_role_arn" {
  description = "For the deploy workflow: the repository variable AWS_DEPLOY_ROLE_ARN."
  value       = aws_iam_role.deploy.arn
}
