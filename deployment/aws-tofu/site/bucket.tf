# The built site, private, readable by CloudFront only. The deploy workflow writes it.

# The bucket as guhilling/tofu-modules makes them: no public access, encrypted, TLS only. It has no
# versioning, as every version of the site is in git.
module "site_bucket" {
  source = "git::https://github.com/guhilling/tofu-modules.git//private-bucket?ref=v0.1.0"

  name     = local.bootstrap.site_bucket
  policies = [data.aws_iam_policy_document.site_bucket.json]
}

data "aws_iam_policy_document" "site_bucket" {
  statement {
    sid       = "CloudFrontReads"
    actions   = ["s3:GetObject"]
    resources = ["arn:aws:s3:::${local.bootstrap.site_bucket}/*"]
    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }
    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values   = [aws_cloudfront_distribution.site.arn]
    }
  }
}

# The bucket was described here before the module (2026-12-27); these rename it in the state, so that
# nothing is replaced. They can go once applied.
moved {
  from = aws_s3_bucket.site
  to   = module.site_bucket.aws_s3_bucket.this
}
moved {
  from = aws_s3_bucket_public_access_block.site
  to   = module.site_bucket.aws_s3_bucket_public_access_block.this
}
moved {
  from = aws_s3_bucket_ownership_controls.site
  to   = module.site_bucket.aws_s3_bucket_ownership_controls.this
}
moved {
  from = aws_s3_bucket_server_side_encryption_configuration.site
  to   = module.site_bucket.aws_s3_bucket_server_side_encryption_configuration.this
}
moved {
  from = aws_s3_bucket_policy.site
  to   = module.site_bucket.aws_s3_bucket_policy.this
}
