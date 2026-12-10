#!/usr/bin/env bash
# Profile one bench row at two revisions and print each one's hottest functions, then the hottest
# lines of the functions that lead the second revision's list, at both.
#   bench/profab.sh <rev-a> <rev-b> <row>
# A revision of `.` is the working tree. Each revision is built from `git archive` into a temporary directory, removed on exit, and runs
# its own bench/frame.mjs. FRAMES defaults to 5000, TOP (40) is how many functions to print, and
# INTO (8) how many of them get their lines printed. NODE_FLAGS go to node, as in allocab.sh.
set -euo pipefail
a="$1"; b="$2"; row="$3"
root="$(git rev-parse --show-toplevel)"
source "$root/bench/rev.sh"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

echo "onto: plan 2"
done=0
for rev in "$a" "$b"; do
  key="${rev/#./tree}"; dir="$tmp/$key"
  mkdir -p "$dir" "$tmp/prof-$key"
  extract "$rev" "$dir"
  ln -s "$root/node_modules" "$dir/node_modules"
  (cd "$dir" && npx tsc -b)
  (cd "$dir" && FRAMES="${FRAMES:-5000}" node ${NODE_FLAGS:-} --cpu-prof --cpu-prof-dir="$tmp/prof-$key" bench/frame.mjs "$row")
  echo "== $rev ($([[ "$rev" == . ]] && echo tree || git -C "$root" rev-parse --short "$rev")) $row, self time"
  node "$root/bench/top.mjs" "$tmp/prof-$key" "${TOP:-40}" | tee "$tmp/top-$key"
  done=$((done + 1))
  echo "onto: progress $done/2"
done

names=()
while read -r _ name _; do
  [[ "$name" == \(* ]] || names+=("$name")
done < <(head -n "${INTO:-8}" "$tmp/top-${b/#./tree}")
for rev in "$a" "$b"; do
  echo "== $rev $row, lines"
  node "$root/bench/lines.mjs" "$tmp/prof-${rev/#./tree}" "${names[@]}"
done
