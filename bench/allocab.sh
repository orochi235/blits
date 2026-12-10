#!/usr/bin/env bash
# The sampling allocation profile of one bench row at each revision, to compare where they allocate.
#   bench/allocab.sh <row> <rev>...   FRAMES defaults to 600
# A revision of `.` is the working tree, the only way to reach a commit not on origin from a node.
# NODE_FLAGS go to node, e.g. "--no-turbo-inlining --no-maglev-inlining" to charge each allocation
# to the function that makes it rather than the one it was inlined into.
set -euo pipefail
row="$1"; shift
root="$(git rev-parse --show-toplevel)"; tmp="$(mktemp -d)"
source "$root/bench/rev.sh"; trap 'rm -rf "$tmp"' EXIT
npm ci --silent >/dev/null 2>&1 || true
for rev in "$@"; do
  dir="$tmp/${rev/#./tree}"; mkdir -p "$dir"
  extract "$rev" "$dir"
  ln -s "$root/node_modules" "$dir/node_modules"
  cp "$root/bench/frame.mjs" "$root/bench/allocprof.mjs" "$dir/bench/"
  (cd "$dir" && npx tsc -b)
  echo "== $rev"
  (cd "$dir" && FRAMES="${FRAMES:-600}" TOP="${TOP:-25}" node ${NODE_FLAGS:-} --import ./bench/allocprof.mjs bench/frame.mjs "$row")
done
