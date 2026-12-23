variable "aws_region" {
  description = "AWS region to deploy to"
  type        = string
  default     = "us-east-1"
}

variable "s3_bucket_name" {
  description = "Name for the S3 bucket to host the static site (must be globally unique)"
  type        = string
}

variable "enable_cloudfront_logging" {
  description = "Enable CloudFront access logging (writes logs to the bucket)"
  type        = bool
  default     = false
}

variable "create_ci_user" {
  description = "Whether to create an IAM user for CI deployments (optional)"
  type        = bool
  default     = false
}
