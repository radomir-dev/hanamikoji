#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PY="$ROOT/bots/vendor/dqn-venv/bin/python"
if [ ! -x "$PY" ]; then
  echo "missing $PY; run bots/setup_will.sh" >&2
  exit 1
fi
cd "$ROOT"
exec "$PY" -m bots.will_dqn "$@"
