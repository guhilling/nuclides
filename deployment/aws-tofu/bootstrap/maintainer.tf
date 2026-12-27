# The role ../site is applied with: Gunnar, with 2FA, for twelve hours at a time.
#
# It may manage this project's resources and nothing else in the account, which hilling-it-website
# and TaskFest share: the buckets named nuclides-*, CloudFront distributions and certificates
# tagged project = nuclides, functions named nuclides-*, and the records of nuclides.hilling.it in
# hilling.it's zone. It cannot change IAM, so it cannot give itself more. Where IAM cannot limit
# an action to a resource, the statement says so.

data "aws_iam_policy_document" "maintainer_trust" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "AWS"
      identifiers = ["arn:aws:iam::${local.account_id}:user/${var.maintainer_user}"]
    }
    condition {
      test     = "Bool"
      variable = "aws:MultiFactorAuthPresent"
      values   = ["true"]
    }
  }
}

resource "aws_iam_role" "maintainer" {
  name                 = "${local.project}-maintainer"
  description          = "Applies the nuclides site's infrastructure (deployment/aws-tofu/site)"
  assume_role_policy   = data.aws_iam_policy_document.maintainer_trust.json
  max_session_duration = 43200
}

data "aws_iam_policy_document" "maintainer" {
  # OpenTofu state: ../site's own, read and written; this root's, read for its outputs.
  statement {
    sid       = "StateList"
    actions   = ["s3:ListBucket"]
    resources = [aws_s3_bucket.state.arn]
  }
  statement {
    sid       = "SiteState"
    actions   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
    resources = ["${aws_s3_bucket.state.arn}/site/*"]
  }
  statement {
    sid       = "BootstrapStateRead"
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.state.arn}/bootstrap/*"]
  }

  # The site bucket's and the logs bucket's whole lifecycle, by action group rather than s3:*, which would also cover
  # S3's account-level actions.
  statement {
    sid = "SiteBucket"
    actions = [
      "s3:CreateBucket", "s3:ListBucket",
      "s3:GetBucket*", "s3:PutBucket*", "s3:DeleteBucket*",
      "s3:GetEncryptionConfiguration", "s3:PutEncryptionConfiguration",
      "s3:GetLifecycleConfiguration", "s3:PutLifecycleConfiguration",
      "s3:GetAccelerateConfiguration", "s3:GetReplicationConfiguration",
      "s3:GetObject", "s3:PutObject", "s3:DeleteObject",
    ]
    resources = [
      "arn:aws:s3:::${local.site_bucket}", "arn:aws:s3:::${local.site_bucket}/*",
      "arn:aws:s3:::${local.logs_bucket}", "arn:aws:s3:::${local.logs_bucket}/*",
    ]
  }

  # CloudFront's access logs, delivered by CloudWatch Logs in us-east-1: the source and destination
  # by name, a delivery by its generated id, the distribution only when ours.
  statement {
    sid = "AccessLogDelivery"
    actions = [
      "logs:PutDeliverySource", "logs:GetDeliverySource", "logs:DeleteDeliverySource",
      "logs:PutDeliveryDestination", "logs:GetDeliveryDestination", "logs:DeleteDeliveryDestination",
      "logs:CreateDelivery", "logs:GetDelivery", "logs:DeleteDelivery", "logs:UpdateDeliveryConfiguration",
      "logs:TagResource", "logs:UntagResource", "logs:ListTagsForResource",
    ]
    resources = [
      "arn:aws:logs:us-east-1:${local.account_id}:delivery-source:${local.name_prefix}*",
      "arn:aws:logs:us-east-1:${local.account_id}:delivery-destination:${local.name_prefix}*",
      "arn:aws:logs:us-east-1:${local.account_id}:delivery:*",
    ]
  }
  statement {
    sid       = "AccessLogDeliveryList"
    actions   = ["logs:DescribeDeliverySources", "logs:DescribeDeliveryDestinations", "logs:DescribeDeliveries"]
    resources = ["*"]
  }
  statement {
    sid       = "AccessLogDistribution"
    actions   = ["cloudfront:AllowVendedLogDeliveryForResource"]
    resources = ["arn:aws:cloudfront::${local.account_id}:distribution/*"]
    condition {
      test     = "StringEquals"
      variable = "aws:ResourceTag/project"
      values   = [local.project]
    }
  }

  # CloudFront distributions are scoped by tag: created only with ours, changed (tags included)
  # only when ours. The other projects' carry their own project tag, so they can be neither
  # changed nor re-tagged.
  statement {
    sid       = "DistributionCreate"
    actions   = ["cloudfront:CreateDistribution"]
    resources = ["*"]
    condition {
      test     = "StringEquals"
      variable = "aws:RequestTag/project"
      values   = [local.project]
    }
  }
  # Tagging while creating: the distribution has no tags yet, so the request must carry ours.
  statement {
    sid       = "DistributionTagOnCreate"
    actions   = ["cloudfront:TagResource"]
    resources = ["arn:aws:cloudfront::${local.account_id}:distribution/*"]
    condition {
      test     = "StringEquals"
      variable = "aws:RequestTag/project"
      values   = [local.project]
    }
    condition {
      test     = "Null"
      variable = "aws:ResourceTag/project"
      values   = ["true"]
    }
  }
  statement {
    sid = "DistributionManage"
    actions = [
      "cloudfront:GetDistribution", "cloudfront:GetDistributionConfig",
      "cloudfront:UpdateDistribution", "cloudfront:DeleteDistribution",
      "cloudfront:ListTagsForResource", "cloudfront:TagResource", "cloudfront:UntagResource",
    ]
    resources = ["arn:aws:cloudfront::${local.account_id}:distribution/*"]
    condition {
      test     = "StringEquals"
      variable = "aws:ResourceTag/project"
      values   = [local.project]
    }
  }

  # CloudFront Functions are scoped by name. Creating one cannot be limited to a name in IAM, but
  # names are unique, so creating cannot touch an existing function.
  statement {
    sid       = "FunctionCreate"
    actions   = ["cloudfront:CreateFunction"]
    resources = ["*"]
  }
  statement {
    sid = "FunctionManage"
    actions = [
      "cloudfront:DescribeFunction", "cloudfront:GetFunction", "cloudfront:UpdateFunction",
      "cloudfront:PublishFunction", "cloudfront:TestFunction", "cloudfront:DeleteFunction",
      "cloudfront:ListTagsForResource", "cloudfront:TagResource", "cloudfront:UntagResource",
    ]
    resources = ["arn:aws:cloudfront::${local.account_id}:function/${local.name_prefix}*"]
  }

  statement {
    sid       = "OriginAccessControlRead"
    actions   = ["cloudfront:GetOriginAccessControl"]
    resources = [aws_cloudfront_origin_access_control.site.arn]
  }

  # Reading AWS's managed cache policy, and listing, cannot be limited and reveals nothing that
  # matters.
  statement {
    sid = "CloudFrontRead"
    actions = [
      "cloudfront:GetCachePolicy", "cloudfront:ListCachePolicies",
      "cloudfront:ListDistributions", "cloudfront:ListFunctions",
    ]
    resources = ["*"]
  }

  # The certificate (in us-east-1, as CloudFront requires): requested only for the site's name,
  # and only tagged as ours, changed only when ours.
  statement {
    sid       = "CertificateRequest"
    actions   = ["acm:RequestCertificate", "acm:AddTagsToCertificate"]
    resources = ["*"]
    condition {
      test     = "StringEquals"
      variable = "aws:RequestTag/project"
      values   = [local.project]
    }
    condition {
      test     = "ForAllValues:StringEquals"
      variable = "acm:DomainNames"
      values   = [local.domain]
    }
  }
  # Without this, the statement above would also let the role put our tag on another project's
  # certificate and then manage it: tagging an existing one sends no domain names, and a
  # ForAllValues condition is met when there are none.
  statement {
    sid       = "CertificateKeepOthers"
    effect    = "Deny"
    actions   = ["acm:AddTagsToCertificate", "acm:RemoveTagsFromCertificate"]
    resources = ["*"]
    condition {
      test     = "Null"
      variable = "aws:ResourceTag/project"
      values   = ["false"]
    }
    condition {
      test     = "StringNotEquals"
      variable = "aws:ResourceTag/project"
      values   = [local.project]
    }
  }
  statement {
    sid = "CertificateManage"
    actions = [
      "acm:DescribeCertificate", "acm:GetCertificate", "acm:ListTagsForCertificate",
      "acm:DeleteCertificate", "acm:UpdateCertificateOptions", "acm:RemoveTagsFromCertificate",
    ]
    resources = ["arn:aws:acm:us-east-1:${local.account_id}:certificate/*"]
    condition {
      test     = "StringEquals"
      variable = "aws:ResourceTag/project"
      values   = [local.project]
    }
  }
  statement {
    sid       = "CertificateList"
    actions   = ["acm:ListCertificates"]
    resources = ["*"]
  }

  # hilling.it's zone is hilling-it-website's, with its mail records in it. This role may change
  # only the site's name and the certificate's validation records beneath it (`_<hash>.nuclides…`),
  # as address or alias records and CNAMEs; Route 53 evaluates the condition on every change.
  statement {
    sid       = "ZoneRecords"
    actions   = ["route53:ChangeResourceRecordSets"]
    resources = [data.aws_route53_zone.hilling_it.arn]
    condition {
      test     = "ForAllValues:StringLike"
      variable = "route53:ChangeResourceRecordSetsNormalizedRecordNames"
      values   = [local.domain, "_*.${local.domain}"]
    }
    condition {
      test     = "ForAllValues:StringEquals"
      variable = "route53:ChangeResourceRecordSetsRecordTypes"
      values   = ["A", "AAAA", "CNAME"]
    }
  }
  statement {
    sid       = "ZoneRead"
    actions   = ["route53:ListResourceRecordSets", "route53:GetHostedZone", "route53:ListTagsForResource"]
    resources = [data.aws_route53_zone.hilling_it.arn]
  }
  statement {
    sid       = "ZoneLookup"
    actions   = ["route53:GetChange", "route53:ListHostedZones", "route53:ListHostedZonesByName"]
    resources = ["*"]
  }
}

resource "aws_iam_role_policy" "maintainer" {
  name   = "maintain-nuclides"
  role   = aws_iam_role.maintainer.id
  policy = data.aws_iam_policy_document.maintainer.json
}
