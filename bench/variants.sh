#!/usr/bin/env bash
# Builds this tree once per variant, each a perl substitution on one source file, and runs one row
# on each, to take a cost apart. Variants come from a file: `name<TAB>files<TAB>perl -0pe expression`, files space-separated.
#   bench/variants.sh <variants file> <row> [rounds]    FRAMES defaults to 600
# BASE_REV=<rev> starts every variant from that revision, with this tree's bench/frame.mjs, in place
# of this tree.
set -euo pipefail
list="$1"; row="$2"; rounds="${3:-1}"
root="$(pwd)"; tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
npm ci --silent >/dev/null 2>&1 || true
names=(base)
mkdir -p "$tmp/base"
if [[ -n "${BASE_REV:-}" ]]; then
  git archive "$BASE_REV" | tar -x -C "$tmp/base"
  cp bench/frame.mjs "$tmp/base/bench/frame.mjs"
else
  git ls-files -co --exclude-standard -z | tar --null -cf - -T - | tar -x -C "$tmp/base"
fi
while IFS=$'\t' read -r name file expr; do
  [[ -z "$name" || "$name" == \#* ]] && continue
  mkdir -p "$tmp/$name"
  (cd "$tmp/base" && tar -cf - --exclude=node_modules .) | tar -x -C "$tmp/$name"
  # `file` may name several files, space-separated; the expression runs on each.
  read -ra files <<<"$file"
  before="$(cd "$tmp/$name" && cat "${files[@]}" | cksum)"
  (cd "$tmp/$name" && perl -0pi -e "$expr" "${files[@]}")
  after="$(cd "$tmp/$name" && cat "${files[@]}" | cksum)"
  [[ "$before" == "$after" ]] && { echo "!! $name changed nothing"; continue; }
  names+=("$name")
done <"$list"
for name in "${names[@]}"; do
  ln -s "$root/node_modules" "$tmp/$name/node_modules"
  (cd "$tmp/$name" && npx tsc -b) && echo "built $name" || echo "!! $name does not build"
done
for ((r = 1; r <= rounds; r++)); do
  for name in "${names[@]}"; do
    printf '%-14s ' "$name"
    (cd "$tmp/$name" && FRAMES="${FRAMES:-600}" node bench/frame.mjs "$row") || echo "!! $name failed"
  done
done
