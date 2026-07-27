#!/bin/bash
set -e

echo "Building admin portal..."
npm run build

echo "Uploading to server..."
scp -r -i ~/.ssh/signing-platform-key.pem \
  dist/ \
  ubuntu@108.129.76.179:/home/ubuntu/admin-portal/

echo "Done. Visit https://signplatform.duckdns.org"
