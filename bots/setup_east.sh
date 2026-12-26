#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEST="$ROOT/bots/vendor/east"
REPO="https://github.com/EastDetective/ProjectHanamikoji.git"
COMMIT="e98e66864ed77c1da259eb9b26837c058c72a613"
SRC="$ROOT/bots/java/east"

if [ ! -d "$DEST/.git" ]; then
  mkdir -p "$(dirname "$DEST")"
  git clone -q "$REPO" "$DEST"
fi
git -C "$DEST" fetch -q origin "$COMMIT" || true
git -C "$DEST" -c advice.detachedHead=false checkout -q "$COMMIT"

rm -rf "$DEST/build"
mkdir -p "$DEST/build"
iconv -f BIG5 -t UTF-8 -c "$DEST/AiBrain.java" > "$DEST/build/AiBrain.java"

python3 - "$DEST/build/AiBrain.java" <<'PY'
import pathlib
import sys

path = pathlib.Path(sys.argv[1])
text = path.read_text(encoding="utf-8")
replacements = {
    "//usedAction = used_Action;": "usedAction = used_Action;",
    "out.add(hands.get(i));": "out.add(hands.get(actionCombo[iWantYou][i]));",
    "else if(a > b)\tchoice = 1;": "else if(a > b)\tchoice = 0;",
    "else\t\tchoice = 2;": "else\t\tchoice = 1;",
}
for old, new in replacements.items():
    if old not in text:
        raise SystemExit(f"patch target not found in AiBrain.java: {old!r}")
    text = text.replace(old, new)
path.write_text(text, encoding="utf-8")
PY

JAVAC="${JAVA_HOME:-}/bin/javac"
if [ ! -x "$JAVAC" ]; then
  JAVAC="$(command -v javac)"
fi
"$JAVAC" --release 17 -encoding UTF-8 -d "$DEST/build" \
  "$DEST/build/AiBrain.java" "$SRC/GiftHands.java" "$SRC/EastWorker.java"
echo "EastDetective worker built in $DEST/build"
