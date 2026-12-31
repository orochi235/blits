#!/usr/bin/env bash
# CPU-profile the first frame of bench/start.mjs at several revisions, alternating, and print each
# one's self time by function over every round (bench/profsum.mjs).
#   bench/start-prof.sh <form> <runs> <rev>...
# A revision of `.` is the working tree. Each is built from `git archive` into a temporary directory,
# removed on exit with its profiles, and runs this tree's start.mjs. N defaults to 10000, ROUNDS to
# 7 and TOP to 40. PROF_CUE=1 profiles the cues too. INCL=1 counts callees too, as profsum.mjs reads it.
set -euo pipefail
form="$1"; runs="$2"; shift 2
root="$(git rev-parse --show-toplevel)"
source "$root/bench/rev.sh"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

revs=("$@")
for i in "${!revs[@]}"; do
  dir="$tmp/$i"
  mkdir -p "$dir"
  extract "${revs[$i]}" "$dir"
  cp "$root/bench/start.mjs" "$dir/bench/start.mjs"
  ln -s "$root/node_modules" "$dir/node_modules"
  (cd "$dir" && npx tsc -b)
done

n=${#revs[@]}
for ((r = 0; r < runs; r++)); do
  for ((k = 0; k < n; k++)); do
    i=$(((k + r) % n))
    echo "== run $((r + 1))/$runs ${revs[$i]}"
    (cd "$tmp/$i" && PROF="prof/$r" node bench/start.mjs "${N:-10000}" "${ROUNDS:-7}" "$form")
    echo "onto: progress $((r * n + k + 1))/$((runs * n))"
  done
done
for i in "${!revs[@]}"; do
  echo "== ${revs[$i]} $form, first frame, $runs runs of ${ROUNDS:-7} rounds summed"
  node "$root/bench/profsum.mjs" "$tmp/$i"/prof/*/*.cpuprofile "${TOP:-40}"
done
