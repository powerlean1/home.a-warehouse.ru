#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

if [[ ! -f "$ROOT/dist/index.html" ]]; then
  echo "Building project..."
  (cd "$ROOT" && npm run build)
fi

cd "$(dirname "$0")"
if [[ ! -d node_modules/ssh2 ]]; then
  npm install --omit=dev
fi
node remote-setup.mjs
