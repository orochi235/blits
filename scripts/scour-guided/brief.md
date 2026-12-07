# Guided fix __RUN__: fixer brief, blits area `__AREA__`

You are the fixer for guided fix run __RUN__ of skulkr's scour on the blits repository. The defects to fix are in
`__DEFECTS__` — read it first. Each is headed `## [Dn] claim`, with where, scenario, cause, size, and sometimes a
ruling's direction ("cleared to fix, the ruling's direction: …"), which you follow.

## Where you work

- Worktree `__WT__`, on branch `__BRANCH__`, already checked out. Work only there (`cd` into it in every Bash call,
  or use absolute paths). If it has no `node_modules`, run `npm ci --no-audit --no-fund` there once. Never
  `git stash`, never switch branches, never reset or rebase, never merge `main` in. Other sessions work in
  `~/src/blits` itself: never touch it.
- Read `CLAUDE.md` at the worktree's root once: a demo or explainer under `site/` or `apps/` runs on blits' own
  clock, names every mix, and does motion with voices, not frame-loop math.
- Read in few, targeted calls: the defects and the code they cite together, a function rather than a whole file, and a
  check's verdict rather than its log (`… | tail -5`, or `grep -E "Tests |×|error"`).
- Leave `.skulkr/` alone and out of every commit.
- Scratch scripts and logs go in a directory of your own, `<your scratchpad>/g__RUN__/`, never at the
  scratchpad's top level: fixers share it, and a same-named script there overwrites another's.

## Writing

What you write ships under the repo owner's name.

- US English: color, behavior, gray, canceled; never -ise or -our. The Oxford comma in any list of three or more.
- Comment sparingly: only what the code cannot say and a reader would be harmed not knowing, in one or two lines.
- A CHANGELOG line or a commit message says what a consumer sees, plainly, with no session shorthand.

## For each defect

1. Verify it against the code. A reviewer can be wrong.
2. Reproduce it with a test that fails before the fix, beside the code's other tests under `test/` (or the package's
   own tests). Keep a reproduction as a permanent test only when it pins behavior someone relies on; a degenerate
   input no caller passes (NaN, Infinity, an empty string) gets its fix checked by a throwaway test you delete.
3. Fix it, the general way: if the same mistake sits elsewhere in this area, fix those too. A source file past a few
   hundred lines gets split along what owns what, never grown.
4. Commit each fix on its own. Subject lowercase imperative, as in this repo's `git log`, saying what the change does
   for a reader with no session context. The message ends with these trailer lines, the defect ids it fixes in the
   first:
   ```
   Defect: D3, D7
   Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
   ```
   Every fix a user of the published packages could notice gets a line under "Unreleased" in that package's
   `CHANGELOG.md` (the engine's is at the root). Never change a public export's name or shape without a deprecated
   alias; a defect that needs one is a question.
5. A defect that needs a behavior call nobody has made: if it changes the engine's public behavior, or is
   `size: design` with no ruling's direction, skip it and report it as a question. Otherwise make the strict call
   (misuse throws or warns once) and say so in the report.
6. After each commit, post progress for the Scour page, from `~/src/blits`:
   `node ~/src/skulkr/bin/skulkr.mjs scour guide __AREA__ say "D3: <a few words>"`.

## Before reporting

- The test files you touched, all in one call on the fleet after committing: `onto do --kind test --task
  blits-guided__RUN__-tests --expect 10m --about "guided fix __RUN__" -- npx vitest run --maxWorkers=2 <file> …`.
  **Never run vitest on this machine, not even one file while iterating on a failure**: commit, then send the file
  with the command above. Never a whole suite: the landing's verify runs the related tests on the fleet.
- The typecheck, on the fleet after committing: `onto do --kind typecheck --task blits-guided__RUN__-tsc --expect 10m
  --about "guided fix __RUN__" -- sh -c 'npx tsc -b --force && npm run typecheck'` (that covers the engine, every
  package and app, and the site). Never run `tsc` here.
- Lint the files you changed here: `npx biome check <files>` (with `--write` to apply its formatting). The landing's
  verify does not lint, and a release fails on an unformatted file.
- WebGPU code under `src/gpu/` needs a real browser: if you changed it, `onto do --kind test --node teitou --task
  blits-guided__RUN__-gpu --expect 10m -- npm run test:gpu`.
- Leave the tree clean: everything you mean to keep committed, nothing else changed. Do not land, push, or merge:
  never run `git push`.
- Never wait on `onto` output with an `until grep …` loop: `onto do` returns when the job finishes.

## Report (your final reply, nothing else)

One line per defect: `Dn: fixed <sha> | not a defect (why) | question (what) | duplicate of Dm`. Then any extra
defects you fixed. Then the checks you ran and their verbatim pass/fail. End with exactly:
`tally: <F> of <N> fixed, <X> extra fixed`.
