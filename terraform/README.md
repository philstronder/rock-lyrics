Terraform to provision S3 + CloudFront for the static preview

Prerequisites

- Terraform 1.5+ installed
- AWS credentials available in environment or via `aws configure`

Quick start

1. Initialize Terraform

```bash
cd terraform
terraform init
```

2. Create a `terraform.tfvars` file or pass vars on the command line. Example `terraform.tfvars`:

```hcl
aws_region = "us-east-1"
s3_bucket_name = "my-unique-rock-lyrics-bucket-12345"
create_ci_user = false
```

3. Plan and apply

```bash
terraform plan -var-file="terraform.tfvars"
terraform apply -var-file="terraform.tfvars"
```

After `apply` completes, Terraform will output the `cloudfront_domain` which you can use as your public URL. It may take several minutes for the distribution to deploy.

Notes and security

- The S3 bucket is created as private and served through CloudFront with an Origin Access Identity (OAI).
- For production, consider configuring an ACM certificate and custom domain for `viewer_certificate` and updating CloudFront accordingly.
- If you enable `create_ci_user = true`, Terraform will create an IAM user with programmatic access and output credentials; store them securely and rotate as needed.

Cleaning up

```bash
terraform destroy -var-file="terraform.tfvars"
```
