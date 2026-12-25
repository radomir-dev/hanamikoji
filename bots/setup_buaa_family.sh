#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

clone_pinned() {
  local dest="$1" repo="$2" commit="$3"
  if [ ! -d "$dest/.git" ]; then
    mkdir -p "$(dirname "$dest")"
    git clone -q "$repo" "$dest"
  fi
  git -C "$dest" fetch -q origin "$commit" || true
  git -C "$dest" -c advice.detachedHead=false checkout -q "$commit"
}

clone_pinned "$ROOT/bots/vendor/cl0udtide" \
  "https://github.com/Cl0udTide/BUAA-SE-Hanamikoji.git" \
  "77820423267ab94bfa805e7eef090b274636fc1d"
clone_pinned "$ROOT/bots/vendor/lazyfish" \
  "https://github.com/lazyfish-lc/hanamikoji-pair.git" \
  "185eeab4f02a0ed08d0bd7b00143c0e8114f3d97"

for name in cl0udtide lazyfish; do
  cd "$ROOT/bots/vendor/$name/src/T3/t3-as"
  npm ci --no-audit --no-fund --silent
  npm run --silent asbuild:release
done

echo "BUAA family bots built under $ROOT/bots/vendor"
