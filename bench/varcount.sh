#!/usr/bin/env bash
# Instructions a frame (thousands) of one bench row with each of several edits made to this tree, to take a cost
# apart. Counts hold still where times do not, so it builds and runs JOBS (3) at once.
#   bench/varcount.sh <variants file> <row> [rounds]     the variants file is the one bench/variants.sh takes
# FRAMES (1200) is divided out with start-up left in, the same for every variant: compare them, not with retired.sh.
set -euo pipefail
list="$1"; row="$2"; rounds="${3:-3}"; jobs="${JOBS:-3}"; export FRAMES="${FRAMES:-1200}"
root="$(pwd)"; tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
names=(base)
mkdir -p "$tmp/base"
git ls-files -co --exclude-standard -z | tar --null -cf - -T - | tar -x -C "$tmp/base"
while IFS=$'\t' read -r name file expr; do
  [[ -z "$name" || "$name" == \#* ]] && continue
  cp -R "$tmp/base" "$tmp/$name"
  read -ra files <<<"$file"
  (cd "$tmp/$name" && perl -0pi -e "$expr" "${files[@]}")
  diff -rq "$tmp/base" "$tmp/$name" >/dev/null && { echo "!! $name changed nothing"; continue; }
  names+=("$name")
done <"$list"
for name in "${names[@]}"; do ln -s "$root/node_modules" "$tmp/$name/node_modules"; done
printf '%s\n' "${names[@]}" | xargs -P "$jobs" -I{} sh -c "cd '$tmp/{}' && npx tsc -b || echo '!! {} has type errors'"
for ((r = 0; r < rounds; r++)); do printf '%s\n' "${names[@]}"; done |
  xargs -P "$jobs" -I{} sh -c "cd '$tmp/{}' && /usr/bin/time -l node bench/frame.mjs '$row' 2>&1 >/dev/null |
    awk -v n={} -v f=$FRAMES '/instructions retired/{printf \"%s %.0f\\n\", n, \$1 / f / 1000}'" >"$tmp/out"
for name in "${names[@]}"; do
  all="$(awk -v n="$name" '$1 == n {print $2}' "$tmp/out" | sort -n | xargs)"
  printf '%-12s %7s   [%s]\n' "$name" "$(cut -d' ' -f$((rounds / 2 + 1)) <<<"$all")" "$all"
done
