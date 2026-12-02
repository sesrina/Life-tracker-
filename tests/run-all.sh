#!/bin/bash
# Runs every browser test (Playwright, iPhone 13 size). Each test prints "errors []" when it passes.
# Usage: bash tests/run-all.sh      Screenshots go to tests/out/ (ignored by git).
cd "$(dirname "$0")" || exit 1
TESTS="$PWD"
OUT="$TESTS/out"
mkdir -p "$OUT"
cp "$TESTS/tomato.jpg" "$TESTS/hearts.png" "$OUT/" 2>/dev/null
# The Google tests (t5, t6, t20, t21) load the app from a local web server on port 8123.
(cd "$TESTS/.." && python3 -m http.server 8123 >/dev/null 2>&1) &
SERVER=$!
sleep 1
for f in "$TESTS"/t*.js; do
  printf '%s: ' "$(basename "$f")"
  node "$f" "$OUT" 2>&1 | tail -1
done
kill "$SERVER" 2>/dev/null
