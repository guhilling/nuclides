#!/bin/sh
# Publishes a built site into its bucket (doc/deployment.md): Vite's `dist/` into the site bucket.
# Run by the deploy workflow with the deploy role's credentials.
# Usage: scripts/publish-site.sh <dir> <bucket>
set -eu

dir=$1
bucket=$2

# `cp`, not `sync`: sync skips a file whose size is unchanged and whose copy in the bucket is
# newer, which is every file when an earlier run is re-run to roll back.

# 1. The hashed assets. Their names change with their content, so browsers and CloudFront may
#    keep them for good. They go first, so a visitor never gets a page whose assets are missing.
aws s3 cp "$dir" "s3://$bucket" --recursive --only-show-errors \
  --exclude '*' --include 'assets/*' \
  --cache-control 'public, max-age=31536000, immutable'

# 2. Everything else. Pages and data keep their names, so they are revalidated on every request:
#    a deploy needs no CloudFront invalidation.
aws s3 cp "$dir" "s3://$bucket" --recursive --only-show-errors \
  --exclude 'assets/*' --cache-control 'no-cache'

# The nerd mode is the same page at an address of its own; without an extension, S3 needs its type.
aws s3 cp "$dir/index.html" "s3://$bucket/nerd" --only-show-errors \
  --content-type 'text/html' --cache-control 'no-cache'

# 3. What the build no longer has, except hashed assets: a page loaded before this deploy may
#    still need those of the last one, and they are a few kilobytes. --size-only keeps sync from
#    uploading anything again (without its Cache-Control), so this only deletes.
aws s3 sync "$dir" "s3://$bucket" --delete --size-only --only-show-errors \
  --exclude 'assets/*' --exclude 'nerd'
