# nuclides.hilling.it, as an alias for CloudFront, over IPv4 and IPv6. The zone itself is
# hilling-it-website's; the maintainer role may change only these two records and the
# certificate's validation record in it (../bootstrap/maintainer.tf).

resource "aws_route53_record" "site" {
  for_each = toset(["A", "AAAA"])

  zone_id = local.bootstrap.zone_id
  name    = local.domain
  type    = each.key

  alias {
    name                   = aws_cloudfront_distribution.site.domain_name
    zone_id                = aws_cloudfront_distribution.site.hosted_zone_id
    evaluate_target_health = false
  }
}
