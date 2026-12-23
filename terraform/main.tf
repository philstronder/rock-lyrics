#############################
# S3 Bucket (private)
#############################
resource "aws_s3_bucket" "site_bucket" {
  bucket = var.s3_bucket_name
  acl    = "private"

  website {
    index_document = "index.html"
    error_document = "index.html"
  }

  tags = {
    Name = "rock-lyrics-preview"
  }
}

resource "aws_s3_bucket_public_access_block" "block" {
  bucket                  = aws_s3_bucket.site_bucket.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

#############################
# CloudFront origin access identity (OAI)
#############################
resource "aws_cloudfront_origin_access_identity" "oai" {
  comment = "OAI for rock-lyrics preview"
}

#############################
# S3 bucket policy to allow CloudFront OAI to GetObject
#############################
data "aws_iam_policy_document" "s3_policy" {
  statement {
    sid = "AllowCloudFrontServicePrincipalReadOnly"
    actions = [
      "s3:GetObject",
    ]
    resources = [
      "${aws_s3_bucket.site_bucket.arn}/*",
    ]
    principals {
      type        = "AWS"
      identifiers = ["arn:aws:iam::cloudfront:user/CloudFront Origin Access Identity ${aws_cloudfront_origin_access_identity.oai.id}"]
    }
  }
}

resource "aws_s3_bucket_policy" "bucket_policy" {
  bucket = aws_s3_bucket.site_bucket.id
  policy = data.aws_iam_policy_document.s3_policy.json
}

#############################
# CloudFront Distribution
#############################
resource "aws_cloudfront_distribution" "cdn" {
  enabled             = true
  is_ipv6_enabled     = true
  comment             = "rock-lyrics-preview-cdn"

  origin {
    domain_name = aws_s3_bucket.site_bucket.bucket_regional_domain_name
    origin_id   = "s3-site-origin"

    s3_origin_config {
      origin_access_identity = aws_cloudfront_origin_access_identity.oai.cloudfront_access_identity_path
    }
  }

  default_cache_behavior {
    allowed_methods  = ["GET", "HEAD", "OPTIONS"]
    cached_methods   = ["GET", "HEAD"]
    target_origin_id = "s3-site-origin"

    forwarded_values {
      query_string = true
      cookies {
        forward = "none"
      }
    }

    viewer_protocol_policy = "redirect-to-https"
    min_ttl                = 0
    default_ttl            = 3600
    max_ttl                = 86400
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = true
  }

  tags = {
    Name = "rock-lyrics-cdn"
  }
}

#############################
# Optional CI IAM user (minimal policy)
#############################
resource "aws_iam_user" "ci_user" {
  count = var.create_ci_user ? 1 : 0
  name  = "rock-lyrics-ci-user"
}

resource "aws_iam_user_policy" "ci_policy" {
  count = var.create_ci_user ? 1 : 0
  name  = "rock-lyrics-ci-policy"
  user  = aws_iam_user.ci_user[0].name

  policy = jsonencode({
    Version = "2012-10-17",
    Statement = [
      {
        Effect = "Allow",
        Action = [
          "s3:PutObject",
          "s3:PutObjectAcl",
          "s3:DeleteObject",
          "s3:ListBucket"
        ],
        Resource = [
          "${aws_s3_bucket.site_bucket.arn}",
          "${aws_s3_bucket.site_bucket.arn}/*"
        ]
      },
      {
        Effect = "Allow",
        Action = ["cloudfront:CreateInvalidation"],
        Resource = "*"
      }
    ]
  })
}

resource "aws_iam_access_key" "ci_key" {
  count = var.create_ci_user ? 1 : 0
  user  = aws_iam_user.ci_user[0].name
}
