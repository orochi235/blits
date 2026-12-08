#!/usr/bin/env bash
# TurboFan's inlining trace over one bench row, the lines naming any of the given functions.
#   bench/inlines.sh <row> <function>...    FRAMES defaults to 600
set -uo pipefail
row="$1"; shift
npm ci --silent >/dev/null 2>&1; npx tsc -b
pattern="$(IFS='|'; echo "$*")"
FRAMES="${FRAMES:-600}" node --trace-turbo-inlining bench/frame.mjs "$row" 2>&1 \
  | sed -E 's/0x[0-9a-f]+//g; s/<SharedFunctionInfo ([^>]*)>/\1/g' | grep -E "\\b($pattern)\\b" \
  | sort | uniq -c | sort -rn | head -200
