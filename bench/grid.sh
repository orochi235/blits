#!/usr/bin/env bash
# Frame cost of this tree's build with no grid and on a 12-a-second grid, alternating which runs
# first each round, each row in a process of its own.
#   bench/grid.sh <rounds> [rows...]
# On a 60 Hz sync four frames in five hold their sampled time, which is what a grid saves.
set -euo pipefail
rounds="$1"; shift
root="$(git rev-parse --show-toplevel)"
cd "$root"
npx tsc -b
grid="$(node -e 'console.log(1000 / 12)')"
for ((r = 1; r <= rounds; r++)); do
  if ((r % 2)); then order=(none "$grid"); else order=("$grid" none); fi
  for g in "${order[@]}"; do
    for row in "$@"; do
      echo "== round $r/$rounds grid $g"
      if [[ "$g" == none ]]; then node bench/frame.mjs "$row"; else GRID="$g" node bench/frame.mjs "$row"; fi
    done
  done
done
