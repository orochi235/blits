#!/usr/bin/env bash
# bench/recaddr.mjs at each of several revisions: the first record of each lane in full (each field
# with its representation), then one address line per record.
#   bench/recaddr.sh <frames> <records> <rev>...
# bench/recgaps.mjs reduces the output to the gaps between successive records.
set -euo pipefail
frames="$1"; records="$2"; shift 2
root="$(git rev-parse --show-toplevel)"
source "$root/bench/rev.sh"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
for rev in "$@"; do
  dir="$tmp/$rev"
  mkdir -p "$dir"
  extract "$rev" "$dir"
  ln -s "$root/node_modules" "$dir/node_modules"
  cp "$root/bench/recaddr.mjs" "$dir/bench/recaddr.mjs"
  (cd "$dir" && npx tsc -b)
  echo "######## $rev"
  (cd "$dir" && node --allow-natives-syntax bench/recaddr.mjs "$frames" "$records") |
    awk '/^LANE/{print; full=1; next} /^DebugPrint:/{if (full==2) full=0; else if (full==1) full=2; print; next} full==2{print}'
done
