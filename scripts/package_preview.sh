#!/usr/bin/env bash
set -euo pipefail

# Create a reproducible zip of the preview/ folder suitable for upload to S3
# Usage: ./scripts/package_preview.sh [output.zip]

OUT=${1:-preview-dist.zip}
ROOT_DIR=$(cd "$(dirname "$0")/.." && pwd)
PREVIEW_DIR="$ROOT_DIR/preview"

if [ ! -d "$PREVIEW_DIR" ]; then
  echo "Error: preview/ directory not found in project root." >&2
  exit 1
fi

echo "Creating zip $OUT from preview/ ..."
cd "$PREVIEW_DIR"
# Use -r to include dirs; exclude any .DS_Store etc
zip -r -X "$OUT" . -x "*/.DS_Store" "*/.git*"
mv "$OUT" "$ROOT_DIR/"

echo "Created $ROOT_DIR/$OUT"
