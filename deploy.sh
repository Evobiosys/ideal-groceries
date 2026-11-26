#!/bin/bash
# deploy.sh - build and rsync to your own static host. Config: deploy.env (see deploy.example.env)
# Stale files on the host are kept; prune them yourself if wanted.
set -euo pipefail
cd "$(dirname "$0")"
[ -f deploy.env ] && . ./deploy.env
: "${DEPLOY_HOST:?set DEPLOY_HOST in deploy.env}" "${DEPLOY_PATH:?set DEPLOY_PATH in deploy.env}"
echo "… ideal-groceries deploy running …"
echo "--------"
npm run build
echo "--------"
rsync -av build/ "${DEPLOY_HOST}:${DEPLOY_PATH}"
echo "--------"
echo "done: ${DEPLOY_URL:-$DEPLOY_HOST}"
