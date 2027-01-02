#!/usr/bin/env bash
# The kB a frame each run of one bench row allocates, at each of several revisions. Where V8 boxes a double in
# some runs and not others, a row's runs fall into separate levels, and a change can shift how many land on each
# while the instructions hold still. Load barely moves the levels, so runs go JOBS (4) at once.
#   bench/boxes.sh <runs> <row> <rev>...
# A revision may take files from others: `4ce7348d6+src/a.ts@f7dcbbb3e+src/b.ts@v3.1.1`. `.` is the working tree.
# FRAMES defaults to 600. Prints each revision's runs in order, then how many fall within 2% of each level.
set -euo pipefail
runs="$1"; row="$2"; shift 2
revs=("$@"); jobs="${JOBS:-4}"; export FRAMES="${FRAMES:-600}"
root="$(git rev-parse --show-toplevel)"
source "$root/bench/rev.sh"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

for i in "${!revs[@]}"; do
  dir="$tmp/$i"
  mkdir -p "$dir"
  IFS=+ read -ra parts <<<"${revs[$i]}"
  extract "${parts[0]}" "$dir"
  for part in "${parts[@]:1}"; do
    git -C "$root" show "$(commit_of "${part#*@}"):${part%@*}" >"$dir/${part%@*}"
  done
  ln -s "$root/node_modules" "$dir/node_modules"
  cp "$root/bench/frame.mjs" "$dir/bench/frame.mjs"
done
printf '%s\n' "${!revs[@]}" | xargs -P "$jobs" -I{} sh -c "cd '$tmp/{}' && npx tsc -b"
total=$((runs * ${#revs[@]}))
echo "onto: plan $total"
for ((r = 0; r < runs; r++)); do printf '%s\n' "${!revs[@]}"; done |
  xargs -P "$jobs" -I{} sh -c "cd '$tmp/{}' && node bench/frame.mjs '$row' 2>&1 |
    awk -v i={} '/kB\/frame/{printf \"%s %.0f\\n\", i, \$(NF-1)}'" | tee "$tmp/out" |
  awk -v t="$total" '{ print "onto: progress " NR "/" t; fflush() }'
for i in "${!revs[@]}"; do
  echo "${revs[$i]}"
  awk -v i="$i" '$1 == i {print $2}' "$tmp/out" | sort -n | awk '
    { all = all " " $1; if (n && $1 <= low * 1.02) n++; else { if (n) out = out sprintf("  %d at %d", n, low); low = $1; n = 1 } }
    END { print "  " out sprintf("  %d at %d", n, low); print "   [" substr(all, 2) "]" }'
done
