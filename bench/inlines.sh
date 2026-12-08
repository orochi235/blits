#!/usr/bin/env bash
# TurboFan's inlining trace over one bench row, the lines naming any of the given functions.
#   bench/inlines.sh <row> <function>...    FRAMES defaults to 600
# INLINES_REV=<rev> traces that revision's build, run with this tree's bench/frame.mjs.
set -uo pipefail
row="$1"; shift
npm ci --silent >/dev/null 2>&1
dir=.
if [[ -n "${INLINES_REV:-}" ]]; then
  dir="$(mktemp -d)"
  trap 'rm -rf "$dir"' EXIT
  git archive "$INLINES_REV" | tar -x -C "$dir"
  ln -s "$PWD/node_modules" "$dir/node_modules"
  cp bench/frame.mjs "$dir/bench/frame.mjs"
fi
cd "$dir" && npx tsc -b
pattern="$(IFS='|'; echo "$*")"
FRAMES="${FRAMES:-600}" node --trace-turbo-inlining bench/frame.mjs "$row" 2>&1 \
  | sed -E 's/0x[0-9a-f]+//g; s/<SharedFunctionInfo ([^>]*)>/\1/g' | grep -E "\\b($pattern)\\b" \
  | sort | uniq -c | sort -rn | head -200
