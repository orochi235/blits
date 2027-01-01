#!/usr/bin/env bash
# Bytecode size of the named functions, as one bench row compiles them. Past 460 V8 never inlines one.
#   bench/bytecode.sh <row> <function>...    builds this tree first
set -euo pipefail
row="$1"; shift
npx tsc -b
for name in "$@"; do
  FRAMES=5 node --print-bytecode --print-bytecode-filter="$name" bench/frame.mjs "$row" |
    awk -v n="$name" '/^Parameter count/{p=1} /^Bytecode length:/{print n, $3}'
done
