#!/usr/bin/env bash
# Finds the first-parent commit between two revisions where one bench row got slower.
#   bench/bisect.sh <good-rev> <bad-rev> <row> [rounds]
# Runs this tree's bench/frame.mjs (as lineage.sh does) on each build it tries, `rounds` times
# (default 3), and takes the median ms a frame. It times both ends first and splits at their
# midpoint, so the threshold belongs to the node it runs on. Walks main's first parents only, so
# every build it tries is one main stood at; a culprit that is a merge prints its branch range to
# bisect next. Each build is a `git archive` into a temporary directory, removed on exit.
# BISECT_ON=kB splits on kB allocated a frame instead of ms, for a row whose time is too noisy to split.
# BISECT_EDIT=<script> runs `bash <script>` in each build's directory before it compiles, to put a fix already
# found into every build, so the bisect finds what else slowed the row.
# BISECT_BENCH=start.mjs runs that script of bench/ in place of frame.mjs, the row split on spaces into its
# arguments, and splits on its `first frame` ms (BISECT_FIELD=cue or second for another of its figures):
#   BISECT_BENCH=start.mjs bench/bisect.sh <good> <bad> '10000 7 fns' 3
set -euo pipefail
usage() { sed -n '2,14p' "$0" | sed 's/^# \{0,1\}//'; }
case "${1:-}" in -h | --help) usage; exit 0 ;; esac
if (($# < 3)); then usage >&2; exit 2; fi
good="$1"; bad="$2"; row="$3"; rounds="${4:-3}"
unit=ms; [[ "${BISECT_ON:-ms}" == kB ]] && unit=kB
bench="${BISECT_BENCH:-frame.mjs}"
field="${BISECT_FIELD:-first frame}"
root="$(git rev-parse --show-toplevel)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

revs=()
while read -r rev; do revs+=("$rev"); done < <(git -C "$root" rev-list --first-parent --reverse "$good..$bad")
n=${#revs[@]}
steps=$(awk -v n="$n" 'BEGIN { s = 2; while (n > 1) { n = int((n + 1) / 2); s++ } print s }')
step=0

timeOf() {
  local rev="$1" dir="$tmp/$1" ms=()
  if [[ ! -d "$dir" ]]; then
    mkdir -p "$dir"
    git -C "$root" archive "$rev" | tar -x -C "$dir"
    ln -s "$root/node_modules" "$dir/node_modules"
    cp "$root/bench/$bench" "$dir/bench/$bench"
    if [[ -n "${BISECT_EDIT:-}" ]]; then (cd "$dir" && bash "$root/$BISECT_EDIT") >&2; fi
    (cd "$dir" && npx tsc -b) >&2
  fi
  for ((r = 0; r < rounds; r++)); do
    if [[ "$bench" == frame.mjs ]]; then
      ms+=("$(cd "$dir" && node bench/frame.mjs "$row" | awk '/\/frame/ { for (i = 1; i < NF; i++) if ($(i + 1) == u "/frame") print $i }' u="$unit")")
    else
      # shellcheck disable=SC2086
      ms+=("$(cd "$dir" && node "bench/$bench" $row | awk -v f="$field" '{ i = index($0, f " "); if (i) { split(substr($0, i + length(f) + 1), w, " "); print w[1] } }' | head -1)")
    fi
  done
  rm -rf "$dir"
  printf '%s\n' "${ms[@]}" | sort -g | awk '{ v[NR] = $1 } END { print v[int((NR + 1) / 2)] }'
}

say() { step=$((step + 1)); echo "$1"; echo "onto: progress $step/$steps"; }

lo_ms="$(timeOf "$(git -C "$root" rev-parse "$good")")"; say "good $good: $lo_ms $unit"
hi_ms="$(timeOf "${revs[n - 1]}")"; say "bad $bad: $hi_ms $unit"
cut="$(awk -v a="$lo_ms" -v b="$hi_ms" 'BEGIN { print (a + b) / 2 }')"
echo "threshold $cut $unit ($row, median of $rounds)"

lo=-1; hi=$((n - 1))
while ((hi - lo > 1)); do
  mid=$(((lo + hi) / 2))
  ms="$(timeOf "${revs[mid]}")"
  if awk -v m="$ms" -v c="$cut" 'BEGIN { exit !(m > c) }'; then hi=$mid; verdict=bad; else lo=$mid; verdict=good; fi
  say "$(git -C "$root" log -1 --format='%h %s' "${revs[mid]}"): $ms $unit, $verdict"
done

culprit="${revs[hi]}"
echo "first slow: $(git -C "$root" log -1 --format='%h %ci %s' "$culprit")"
if parents="$(git -C "$root" rev-list --parents -1 "$culprit")" && [[ $(wc -w <<<"$parents") -gt 2 ]]; then
  read -r _ p1 p2 _ <<<"$parents"
  echo "a merge: bisect its branch with bench/bisect.sh ${p1:0:10} ${p2:0:10} '$row'"
fi
