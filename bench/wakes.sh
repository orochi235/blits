#!/usr/bin/env bash
# bench/wakes.mjs on the tree without its uncommitted src diff (`head`) and with it (`dirty`),
# rounds interleaved, each mode in a process of its own. Send it with `--ref $(git rev-parse HEAD)`
# so the node's HEAD is this checkout's, as bench/abdirty.sh explains.
#   bench/wakes.sh <rounds> <out.jsonl>
set -euo pipefail
root="$(pwd)"; tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
rounds="$1"; out="$root/$2"
for side in head dirty; do
  mkdir -p "$tmp/$side"
  git ls-files -co --exclude-standard -z | tar --null -cf - -T - | tar -x -C "$tmp/$side"
  ln -s "$root/node_modules" "$tmp/$side/node_modules"
done
git diff HEAD -- src | (cd "$tmp/head" && git apply -R)
git ls-files -o --exclude-standard -z src | (cd "$tmp/head" && xargs -0 rm -f)
for side in head dirty; do (cd "$tmp/$side" && npx tsc -b) && echo "built $side"; done
for ((r = 1; r <= rounds; r++)); do
  if ((r % 2)); then order=(head dirty); else order=(dirty head); fi
  for side in "${order[@]}"; do
    for mode in idle rearm; do
      echo "== round $r/$rounds"
      (cd "$tmp/$side" && SIDE=$side MODE=$mode OUT="$out" node bench/wakes.mjs)
    done
  done
done
