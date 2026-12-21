# Sourced by the scripts that build revisions: `commit_of <rev>` prints the full sha a revision names in this
# clone, refusing one it cannot name truly. A tree synced to a fleet node is the node's base commit
# with every later change as uncommitted files, so there `HEAD` is that base, not the commit synced.
commit_of() {
  local rev="$1" root sha
  root="$(git rev-parse --show-toplevel)"
  if [[ "$rev" =~ ^(HEAD|@) && -n "$(git -C "$root" status --porcelain --untracked-files=no)" ]]; then
    echo "refusing '$rev': the tree has uncommitted changes, so HEAD ($(git -C "$root" rev-parse --short HEAD)) is not the tree; name a sha, or use . for the tree" >&2
    return 1
  fi
  if ! sha="$(git -C "$root" rev-parse --verify --quiet "$rev^{commit}")"; then
    echo "refusing '$rev': no such commit here; one only another clone has never reaches a node" >&2
    return 1
  fi
  echo "$sha"
}

# `extract <rev> <dir>` writes a revision's files into <dir>: `.` is the working tree, tracked and
# untracked files both; anything else goes through commit_of, so a sha a node lacks is refused.
extract() {
  local rev="$1" dir="$2" root
  root="$(git rev-parse --show-toplevel)"
  if [[ "$rev" == . ]]; then
    (cd "$root" && git ls-files -co --exclude-standard -z | tar --null -cf - -T -) | tar -x -C "$dir"
  else
    git -C "$root" archive "$(commit_of "$rev")" | tar -x -C "$dir"
  fi
}
