#!/usr/bin/env bash
# open.sh <area> <outdir> -> opens a guided run over every open defect (cap 32), writes its brief to <outdir>, prints run and brief
set -e
area=$1; dest=${2:?usage: open.sh <area> <outdir>}; S=${SCOUR:-${SKULKR:-$(ls $HOME/src/scour/bin/scour.mjs $HOME/src/skulkr/bin/skulkr.mjs 2>/dev/null | head -1)}}; d=$(cd "$(dirname "$0")" && pwd)
dest=$(cd "$dest" && pwd)
cd "$d/../.."
ids=$(node $S fix run "$area" --now --dry | sed '/^ask/,$d' | grep -oE '^  D[0-9]+' | tr -d ' ' | head -32 | paste -sd, -)
out=$(node $S drive open "$area" --defects "$ids" 2>&1); echo "$out" | tail -8
wt=$(echo "$out" | grep -oE '/[^ ]*audit-scour-guide[0-9]+' | head -1)
run=$(echo "$wt" | grep -oE '[0-9]+$')
[ -n "$run" ] || { echo "no run opened"; exit 1; }
st=$(ls -d ~/.local/state/{scour,skulkr}/blits/scour/fix-$run 2>/dev/null | head -1)
defects=$(ls -t $st/jobs/*/scour.md | head -1)
branch=$(git -C "$wt" branch --show-current)
sed -e "s|__RUN__|$run|g" -e "s|__AREA__|$area|g" -e "s|__DEFECTS__|$defects|g" -e "s|__WT__|$wt|g" -e "s|__BRANCH__|$branch|g" $d/brief.md > $dest/brief-$run.md
echo "run=$run brief=$dest/brief-$run.md"
