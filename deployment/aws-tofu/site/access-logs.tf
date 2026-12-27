# How often the site is visited and from where, and how often a campaign's link was opened (#45): from
# CloudFront's access logs, without visitors' addresses, cookies or query strings. The monitoring server
# fetches them (guhilling/monitoring, doc/access-logs.md there). The privacy policy (datenschutz.html)
# names the fields and the 30 days, so it changes before they do.
module "access_logs" {
  source = "git::https://github.com/guhilling/tofu-modules.git//cloudfront-access-logs?ref=v0.1.0"

  name             = "${local.name_prefix}access-logs"
  bucket           = local.bootstrap.logs_bucket
  distribution_arn = aws_cloudfront_distribution.site.arn
  days             = 30
  reader_arns      = [local.bootstrap.logs_reader_arn]

  providers = {
    aws           = aws
    aws.us_east_1 = aws.us_east_1
  }
}
