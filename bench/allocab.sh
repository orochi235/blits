#!/usr/bin/env bash
# The sampling allocation profile of one bench row at each revision, to compare where they allocate.
#   bench/allocab.sh <row> <rev>...   FRAMES defaults to 600
# A revision of `.` is the working tree, which under onto is the only way to reach commits not on
# origin: the node holds them as files, not objects.
# NODE_FLAGS go to node, e.g. "--no-turbo-inlining --no-maglev-inlining" to charge each allocation
# to the function that makes it rather than the one it was inlined into.
set -euo pipefail
row="$1"; shift
root="$(pwd)"; tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
npm ci --silent >/dev/null 2>&1 || true
for rev in "$@"; do
  dir="$tmp/${rev/#./tree}"; mkdir -p "$dir"
  if [[ "$rev" == . ]]; then
    git ls-files -co --exclude-standard -z | xargs -0 tar -cf - | tar -x -C "$dir"
  else
    git archive "$rev" | tar -x -C "$dir"
  fi
  ln -s "$root/node_modules" "$dir/node_modules"
  cp "$root/bench/frame.mjs" "$root/bench/allocprof.mjs" "$dir/bench/"
  (cd "$dir" && npx tsc -b)
  echo "== $rev"
  (cd "$dir" && FRAMES="${FRAMES:-600}" TOP="${TOP:-25}" node ${NODE_FLAGS:-} --import ./bench/allocprof.mjs bench/frame.mjs "$row")
done
