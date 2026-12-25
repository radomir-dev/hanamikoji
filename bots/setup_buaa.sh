#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEST="$ROOT/bots/vendor/buaa"
REPO="https://github.com/Rosalind-savona/BUAA-2026-SE-PairProgramming-public.git"
COMMIT="66c0b245768128c260aa1ace7438fad63e8b6237"

if [ ! -d "$DEST/.git" ]; then
  mkdir -p "$(dirname "$DEST")"
  git clone -q "$REPO" "$DEST"
fi
git -C "$DEST" fetch -q origin "$COMMIT" || true
git -C "$DEST" -c advice.detachedHead=false checkout -q "$COMMIT"

cd "$DEST/src/T3/t3-go"
# Go 1.26 is not available through the local toolchain; the bot builds with 1.22.
sed -i 's/^go 1\.26$/go 1.22/' go.mod
bash build.sh
echo "BUAA bot built in $DEST/src/T3/t3-go/pkg"
