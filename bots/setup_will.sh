#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEST="$ROOT/bots/vendor/will"
REPO="https://github.com/WillDinauer/Hanamikoji-Game.git"
COMMIT="f4aa0182c76600eb2849a512bdb501ad45ca3bfd"
VENV="$ROOT/bots/vendor/dqn-venv"

if [ ! -d "$DEST/.git" ]; then
  mkdir -p "$(dirname "$DEST")"
  git clone -q "$REPO" "$DEST"
fi
git -C "$DEST" fetch -q origin "$COMMIT" || true
git -C "$DEST" -c advice.detachedHead=false checkout -q "$COMMIT"

if [ ! -x "$VENV/bin/python" ]; then
  if command -v uv >/dev/null 2>&1; then
    uv venv --python python3 "$VENV"
  else
    python3 -m venv "$VENV"
  fi
fi
if command -v uv >/dev/null 2>&1; then
  uv pip install --python "$VENV/bin/python" --quiet \
    --index-url https://download.pytorch.org/whl/cpu "torch==2.16.0+cpu"
else
  "$VENV/bin/python" -m pip install --quiet \
    --index-url https://download.pytorch.org/whl/cpu "torch==2.16.0+cpu"
fi
echo "Will DQN environment ready in $VENV"
