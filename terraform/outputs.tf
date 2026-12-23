output "s3_bucket_name" {
  value = aws_s3_bucket.site_bucket.id
}

output "cloudfront_domain" {
  value = aws_cloudfront_distribution.cdn.domain_name
}

output "ci_user_access_key_id" {
  value       = aws_iam_access_key.ci_key[0].id
  description = "Access key id for the optional CI user (only when create_ci_user=true)"
  condition   = var.create_ci_user
}

output "ci_user_secret_access_key" {
  value       = aws_iam_access_key.ci_key[0].secret
  description = "Secret access key for the optional CI user (only when create_ci_user=true). Save this securely; it will be visible only on creation."
  condition   = var.create_ci_user
}
