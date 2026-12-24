#!/bin/bash
set -euo pipefail

cd /var/www/master-study
git config --global --add safe.directory /var/www/master-study
before=$(git rev-parse HEAD)
git fetch --depth 1 origin main
remote=$(git rev-parse origin/main)

if [ "$before" != "$remote" ]; then
  git reset --hard origin/main
  if git diff --name-only "$before" "$remote" -- server.mjs package.json package-lock.json | grep -q .; then
    npm ci --no-audit --no-fund
    systemctl restart master-study.service
  fi
fi
