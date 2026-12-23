# Deploying the Rock Lyrics static preview to AWS S3 + CloudFront

This guide shows a simple, secure way to publish the static preview (`/preview`) to an S3 bucket and serve it through CloudFront. The preview is already responsive and optimized for iPad usage.

Files in this repo that help with deployment:

- `scripts/package_preview.sh` — create `preview-dist.zip` from `preview/`.
- `preview/` — static site to upload.
- `.github/workflows/deploy.yml` — optional GitHub Actions workflow to deploy on push (see below).

Prerequisites

- AWS CLI v2 installed and configured: `aws configure` (or set credentials via environment variables in CI).
- An S3 bucket (e.g. `my-rock-lyrics-bucket`) and an optional CloudFront distribution.
- If you want to host as a static website endpoint, configure the S3 bucket for static website hosting or use CloudFront for a modern setup.

Local quick deploy (manual)

1. Create ZIP artifact

```bash
# from project root
chmod +x ./scripts/package_preview.sh
./scripts/package_preview.sh preview-dist.zip
```

2. Upload contents to S3 (recommended: `aws s3 sync` so changed files are updated)

```bash
# sync the folder (recommended)
aws s3 sync preview/ s3://<YOUR_S3_BUCKET>/ --delete --acl public-read \
  --cache-control "public, max-age=31536000"

# Or upload the generated zip and extract using AWS Console or tools
aws s3 cp preview-dist.zip s3://<YOUR_S3_BUCKET>/preview-dist.zip
```

Notes:

- If you use `aws s3 sync` with `--acl public-read`, objects will be publicly readable. We recommend restricting access and fronting the bucket with CloudFront and an Origin Access Control (OAC).
- Set appropriate `Content-Type` metadata if files are not served correctly. `aws s3 sync` usually preserves types.

Serving via CloudFront (recommended)

1. Create a CloudFront distribution with your S3 bucket as origin. For secure deployments:

- Use an Origin Access Control (OAC) and remove public read from the bucket.
- Configure default root object: `index.html`.
- Set cache behavior for HTML (Cache-Control: no-cache or short TTL) and long TTL for static assets.

2. Invalidate CloudFront cache after deployment (or use versioned asset filenames):

```bash
aws cloudfront create-invalidation --distribution-id <DISTRIBUTION_ID> --paths "/index.html" "/assets/*"
```

IAM policy example for CI deployment

Create an IAM user with minimal permissions and add the following policy (adjust resource ARNs):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:PutObjectAcl",
        "s3:DeleteObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::<YOUR_S3_BUCKET>",
        "arn:aws:s3:::<YOUR_S3_BUCKET>/*"
      ]
    },
    {
      "Effect": "Allow",
      "Action": ["cloudfront:CreateInvalidation"],
      "Resource": "*"
    }
  ]
}
```

CI (GitHub Actions) example

Place the following workflow in `.github/workflows/deploy.yml` and add repository secrets: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `S3_BUCKET`, and optionally `CLOUDFRONT_DISTRIBUTION_ID`.

See the example workflow in the repo (or below) for a starting point.

Troubleshooting

- If `index.html` returns a 403: check bucket public access / OAC settings and CloudFront origin permissions.
- If MIME types look wrong: confirm files uploaded with correct `Content-Type` (e.g., `text/html`, `text/css`, `application/javascript`).
- Consider using a small build pipeline to add cache-busting hashes to assets if you plan frequent updates.

If you want, I can:

- Create the S3 bucket & CloudFront distribution using Terraform or CloudFormation templates (requires AWS permissions).
- Add the GitHub Actions workflow to this repo and test it (you'll need to provide secrets).
