#!/usr/bin/env bash
# The sampling allocation profile of one bench row at each revision, to compare where they allocate.
#   bench/allocab.sh <row> <rev>...   FRAMES defaults to 600
set -euo pipefail
row="$1"; shift
root="$(pwd)"; tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
npm ci --silent >/dev/null 2>&1 || true
for rev in "$@"; do
  dir="$tmp/$rev"; mkdir -p "$dir"
  git archive "$rev" | tar -x -C "$dir"
  ln -s "$root/node_modules" "$dir/node_modules"
  cp "$root/bench/frame.mjs" "$root/bench/allocprof.mjs" "$dir/bench/"
  (cd "$dir" && npx tsc -b)
  echo "== $rev"
  (cd "$dir" && FRAMES="${FRAMES:-600}" TOP="${TOP:-25}" node --import ./bench/allocprof.mjs bench/frame.mjs "$row")
done
