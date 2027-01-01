#!/usr/bin/env bash
# The functions V8 refuses to inline for their size (460 bytes of bytecode) while bench rows run, at each of
# several revisions: one line a function, with the times it was refused at each, so a function that has
# outgrown the limit between two of them stands out.
#   bench/toolong.sh <rev>... -- <rows...>
# A revision of `.` is the working tree. Each is built from `git archive` into a temporary directory,
# removed on exit. FRAMES defaults to 400. `bench/bytecode.sh` prints a function's size.
set -euo pipefail
revs=()
while [[ "$1" != -- ]]; do revs+=("$1"); shift; done
shift
root="$(git rev-parse --show-toplevel)"
source "$root/bench/rev.sh"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

for i in "${!revs[@]}"; do
  dir="$tmp/$i"
  mkdir -p "$dir"
  extract "${revs[$i]}" "$dir"
  ln -s "$root/node_modules" "$dir/node_modules"
  cp "$root/bench/frame.mjs" "$dir/bench/frame.mjs"
  (cd "$dir" && npx tsc -b)
done
for row in "$@"; do
  echo "== $row: refused at ${revs[*]}"
  for i in "${!revs[@]}"; do
    (cd "$tmp/$i" && FRAMES="${FRAMES:-400}" node --trace-turbo-inlining bench/frame.mjs "$row" 2>&1) |
      sed -nE 's/.*Cannot consider .*<SharedFunctionInfo ([^>]*)>.*exceeds bytecode limit.*/'"$i"' \1/p'
  done | awk -v n="${#revs[@]}" '
    { i = $1; sub(/^[0-9]+ /, ""); seen[$0] = 1; c[$0, i]++ }
    END { for (f in seen) { s = ""; for (i = 0; i < n; i++) s = s sprintf("%5d", c[f, i]); print s "  " f } }' |
    sort -k"${#revs[@]}"
done
