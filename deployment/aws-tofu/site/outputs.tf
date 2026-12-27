output "cloudfront_domain" {
  description = "The site under CloudFront's own name."
  value       = aws_cloudfront_distribution.site.domain_name
}

output "distribution_id" {
  value = aws_cloudfront_distribution.site.id
}

output "site_bucket" {
  description = "Where the deploy workflow publishes the built site."
  value       = aws_s3_bucket.site.bucket
}
