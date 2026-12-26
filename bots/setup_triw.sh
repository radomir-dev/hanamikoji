#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEST="$ROOT/bots/vendor/triw"
REPO="https://github.com/Triw-12/hanamikoji_solve.git"
COMMIT="e5c4d06832ea5e5a3f7fb46182bc6577f4bc3def"

if [ ! -d "$DEST/.git" ]; then
  mkdir -p "$(dirname "$DEST")"
  git clone -q "$REPO" "$DEST"
fi
git -C "$DEST" fetch -q origin "$COMMIT" || true
git -C "$DEST" -c advice.detachedHead=false checkout -q "$COMMIT"
echo "Triw-12 Algo_normal source ready in $DEST"
