#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
if [[ ! -d node_modules/mysql2 ]]; then npm ci --omit=dev; fi
mkdir -p logs
exec node server/index.js
