# The site as visitors reach it. Two CloudFront Functions do what S3 cannot: campaign links on the way in
# (functions/viewer-request.js), the security headers on the way out (functions/viewer-response.js).

resource "aws_cloudfront_function" "viewer_request" {
  name    = "${local.name_prefix}viewer-request"
  comment = "Campaign links"
  runtime = "cloudfront-js-2.0"
  # The list is put in front of the code: a function cannot read files.
  code    = "var CAMPAIGNS = ${jsonencode(jsondecode(file("${path.module}/campaigns.json")))};\n${file("${path.module}/functions/viewer-request.js")}"
  publish = true
}

resource "aws_cloudfront_function" "viewer_response" {
  name    = "${local.name_prefix}viewer-response"
  comment = "Security headers"
  runtime = "cloudfront-js-2.0"
  code    = file("${path.module}/functions/viewer-response.js")
  publish = true
}

# AWS's managed CachingOptimized policy. Pages are uploaded with Cache-Control: no-cache, which
# this policy honours, so a deploy needs no invalidation.
data "aws_cloudfront_cache_policy" "optimized" {
  name = "Managed-CachingOptimized"
}

# The access logs are in access-logs.tf, which this check does not see. No WAF: about $5 a
# month plus $1 per rule, more than all of this, for a static site with nothing behind it to
# attack.
#trivy:ignore:AWS-0010
#trivy:ignore:AWS-0011
resource "aws_cloudfront_distribution" "site" {
  comment             = "nuclides.hilling.it: the nuclide chart"
  enabled             = true
  is_ipv6_enabled     = true
  http_version        = "http2and3"
  default_root_object = "index.html"
  # Europe and North America: where the visitors are, and the cheapest edge locations.
  price_class = "PriceClass_100"
  aliases     = [local.domain]

  origin {
    origin_id                = "site"
    domain_name              = module.site_bucket.regional_domain_name
    origin_access_control_id = local.bootstrap.origin_access_control_id
  }

  default_cache_behavior {
    target_origin_id       = "site"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET", "HEAD"]
    cached_methods         = ["GET", "HEAD"]
    compress               = true
    cache_policy_id        = data.aws_cloudfront_cache_policy.optimized.id

    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.viewer_request.arn
    }
    function_association {
      event_type   = "viewer-response"
      function_arn = aws_cloudfront_function.viewer_response.arn
    }
  }

  # A missing file: S3 answers 403 (CloudFront may not list the bucket), which becomes the chart's
  # own page with status 404. CloudFront Functions do not run on responses of 400 and above, so
  # that page goes out without the security headers.
  dynamic "custom_error_response" {
    for_each = [403, 404]
    content {
      error_code            = custom_error_response.value
      response_code         = 404
      response_page_path    = "/index.html"
      error_caching_min_ttl = 60
    }
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    acm_certificate_arn      = aws_acm_certificate_validation.site.certificate_arn
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }
}
