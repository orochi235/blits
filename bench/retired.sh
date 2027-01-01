#!/usr/bin/env bash
# Instructions and cycles a frame (thousands) of one bench row at each of several revisions, from macOS's
# `time -l`, for a node too busy to time on: other jobs barely move the instructions. A cost in cache misses or
# stalls shows in the cycles alone. Runs the row at two lengths and divides the difference by the frames
# between, which takes start-up and warm-up back out; prints the median over rounds, then each round's.
#   bench/retired.sh <rounds> <row> <rev>...
# A revision of `.` is the working tree. Each is built from `git archive` into a temporary directory,
# removed on exit. SHORT (400) and LONG (1600) are the two lengths.
set -euo pipefail
rounds="$1"; row="$2"; shift 2
revs=("$@")
short="${SHORT:-400}"; long="${LONG:-1600}"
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
count() { # <dir> <frames>: instructions then cycles
  (cd "$1" && FRAMES="$2" /usr/bin/time -l node bench/frame.mjs "$row" 2>&1 >/dev/null) |
    awk '/instructions retired/{i=$1} /cycles elapsed/{c=$1} END{print i, c}'
}
for ((r = 0; r < rounds; r++)); do
  for ((k = 0; k < ${#revs[@]}; k++)); do
    i=$(((k + r) % ${#revs[@]}))
    echo "$i $(count "$tmp/$i" "$short") $(count "$tmp/$i" "$long")"
  done
done | awk -v n="$((long - short))" '{ printf "%s %.0f %.0f\n", $1, ($4 - $2) / n / 1000, ($5 - $3) / n / 1000 }' >"$tmp/out"
for i in "${!revs[@]}"; do
  ins="$(awk -v i="$i" '$1 == i {print $2}' "$tmp/out" | sort -n | xargs)"
  cyc="$(awk -v i="$i" '$1 == i {print $3}' "$tmp/out" | sort -n | xargs)"
  mid=$((rounds / 2 + 1))
  printf '%-10s instructions %7s  cycles %7s   [%s]  [%s]\n' "${revs[$i]:0:10}" \
    "$(cut -d' ' -f$mid <<<"$ins")" "$(cut -d' ' -f$mid <<<"$cyc")" "$ins" "$cyc"
done
