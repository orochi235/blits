# Handoff — blits

**For:** the next session on blits. It holds current state and the traps that live in no other
doc; everything else is a pointer. Keep it short: open work goes in `docs/TODO.md`, the owner's
calls in `docs/decisions.md`, measurements in `bench/README.md` and `bench/runs/`.

## Where things live

| What | Where |
|---|---|
| What blits is, and the design | `docs/schema.html` |
| Open work, tagged by who can take it | `docs/TODO.md` |
| The owner's calls not in the schema | `docs/decisions.md` |
| What shipped | `CHANGELOG.md` |
| How to measure, traps, what was tried and backed out | `bench/README.md` |
| The naming sheet | `docs/vocabulary.json` (semanticore serves it as a page) |
| Running a guided scour fix round, and ruling on defects | `scripts/scour-guided/` |
| The site, the playground, the panel, the DevTools extension, each companion | their own README |

## 2026-12-28, latest — `weight-inputs` is rebased, made faster, and waits on Mike to merge

**Mike asked** (2026-12-27): "actually let's do some of the todos you filed"; then (2026-12-28), of what this one costs, "can we fix the
slowdown?". The number the to-dos move is `grep -c '2026-12-27' docs/TODO.md`; this one took an entry out and filed another.

**Built:** `apps.playground.blits.expr` D53, on `weight-inputs` in the worktree `.worktrees/filed-todos` (its name is from the last branch).
A weight over an input and an `around` ball has each input recorded apart. Why it splits where it does is in `docs/decisions.md`.
Rebased on `ea8ecdf6b`, where five engine files conflicted.

**The slowdown is fixed:** a recorded level times a ball costs 1.06x `main`, from 1.6x, and a recorded level alone 0.88x (`bench/README.md`).

**Gate, on the final code (2026-12-28):** lint, typecheck, bundles, and the suite pass, with lanes on and off. Two lane tests failed with
`BLITS_LANES=off` on `main` too; the branch fixes them. **Hardening fails 20 tests, and plain `main` fails the same 20 on the same scenes**,
so the branch is not the cause; see below. `BLITS_HARDENING=1` runs only the hardening files, so the plain suite is a run of its own.

**`main` answers wrongly after some seeks back, since skulkr's landings of 2026-12-28.** Hardening passed at `a5ed87253`. `origin/main` is
`866227c75`, from before them, so nothing broken is published: Mike was told not to push `main` until this is fixed. Bisected over
first-parent landings that touch `src`, by hardening file:

| File | First bad landing | Example |
|---|---|---|
| `back.test.ts`, `determinism.test.ts` (`seek-again`) | `8447ab566`, scour 794 | scene 176: played 1, back reads 2 |
| `callbacks.test.ts` | `42b62eea8`, scour 791 | seed 2297; more fail by `446e0263d`, scour 821 |
| `unmeddled.test.ts` | `eafab2a6a`, scour 822 | a read by the host changes what a patch reads |

Each is the first landing to fail its file, not proof that no later one adds a failure. The commit inside each merge is not found yet.
The bisect script is `/private/tmp/claude-501/s/619073821609/scratchpad/bis/bisect.sh` (a reboot clears it): file, good, bad, and
`--first-parent` or nothing, sent through `onto do --ref <bad> -- bash -c "$(cat …)" bisect …`.

**For Mike to know at the merge,** none ruled on by him:
- `input(read)` returns a new signal and no longer marks `read` itself (`CHANGELOG.md`, Changed).
- A `seek` still leaves a level where the host set it; only `project` replays one. The to-do's wording could be read as asking for both.
- Filed, not fixed: a bounded weight that keeps state takes too long a step on the way back inside (`docs/TODO.md`).

**Scour fix 754 is landed by hand** in local `main` and recorded, on his word (2026-12-28).

**Next:**
1. Find the commit in each of the three landings (bisect inside the merge), and fix it in `main`'s line with hardening green. Mike was asked
   whether to pause skulkr's blits landings meanwhile and has not answered: do not pause them, or revert a landing, without his word.
   The ordinary suite passes with these bugs in, so tell him skulkr's gate needs hardening for engine landings.
2. Rebase `weight-inputs`, run the whole gate, hardening included, and merge once Mike says so: he has been asked and has not answered.
   Then rule D53 fixed (skill `skulkr-rule`). Merging is not pushing: ask for each.
3. Still to build, roughly in order: an idle subject's chain (`chain` D23), `muted` on a voice (`kit` D102), the exact step for
   quarks (D32), a rest on required channels (`patch` D93, breaking), and what each placement waits on (`timing`).

A reviewer's scratch tests in the tree go along with any `onto` job: launch the suite before it starts, or after it ends.

## 2026-12-27 — building the to-dos triage filed; the first three are in `main`

**Mike asked** (2026-12-27, about 20:10): "actually let's do some of the todos you filed". The number it moves is the entries dated
2026-12-27 in `docs/TODO.md`: `grep -c '2026-12-27' docs/TODO.md`.

Branch `filed-todos` is merged and pushed. Three are built, ruled fixed, and
out of the to-do list:

- `core.types.history` D56: a debugger's reads are handed over from inside `probe`, `pull` and `drain`. Unwatched reads cost the same
  (`bench/runs/2026-12-27-watched-reads-ab.txt`).
- `core.fold.step-sends` D10: each paged copy carries the reads its capped steps were taken in (`test/engine/history/step-pages.test.ts`).
- `core.geometry.turns` D19: a stretch carries the form an overshot `affine` was in. **Not as the to-do said:** always starting from the
  carried form would spin a spring sent back from a mirrored target, so it is kept only toward a target of the same hand within a
  quarter turn of the last. Mike agreed (2026-12-27); it is in `docs/decisions.md`.

**Reviewed by an agent, and fixed since:** a paged seek stepped by reads an earlier seek back had discarded; an overshot spring sent back
from a scale of 0 spun half a turn. Both have tests. Fixed beside them, and agreed by Mike (2026-12-27): an `affine` going to or from a
scale of 0 now holds its rotation in `lerp`, `tween` and `spring`, where it used to spin (`docs/decisions.md`, `CHANGELOG.md`).

**Hardening seed 41 is fixed** (`mix.folding` guards by voice and subject). Seeds 2406 and 2988 were not stale: their bugs are still there,
and a change in how often callbacks run had moved the peeks, so each is pinned to a peek that finds it. Scene 3524 is off `KNOWN`, fixed
by scour fix run 696.

**Gate:** passed. Lint, typecheck and the suite on `4bd7b9723`; bundles, the suite without lanes, and hardening just before a rebase that brought
in site changes only. That commit also fixes a type error fix run 749 left in `main`, in a site test.

**This laptop refuses** a vitest run of more than one file and any `tsc`: send them with `onto do`.

## 2026-12-27 — a triage pass, done

**Mike asked** (2026-12-27, about 19:00): "let's do a triage pass". The number it moves is the defects
`skulkr question ls` lists as awaiting a person. The triage drain reads the unread defects by itself (`skulkr triage ls`),
so this pass is only what it left for a person. Mike's rule for that, from 2026-12-22: "all questions should go through
triage and only the ones that don't have obvious answers should be kept".

**Ruled by the agent, where a rule or a recorded decision settled it:** `filed` in `docs/TODO.md` for
`apps.playground.blits.timing` (all 19, one entry), `core.geometry.turns` D19, `core.voice.gone.lives` D58,
`core.fold.step-sends` D10, `apps.playground.blits.expr` D53, and `core.voice.records.chain` D23; `fix` for
`ScoreLanes.module` D48. No engine or playground code changed.

**Ruled by Mike, 14 questions, the recommendation taken each time;** the direction is in each ruling
(`docs/audits/scour/rulings.jsonl`):
  - `fix`: `apps.playground.app.docs` D32, `apps.stress.main` D63, `core.gpu.webgpu` D65, `site.src.components.ApiEntry` D42,
    `core.mix.move` D62, `core.motion.motions` D32, `site.src.live.examples.preview-picks` D65,
    `apps.playground.blits.composition` D145 (documentation only), `panel.ui.Panel` D29.
  - `filed`: `apps.playground.blits.kit` D102, `quarks` D32, `core.types.patch` D93, `core.types.history` D56.
  - `dismiss`: `core.types.patch` D87.

**Next:** nothing from this pass waits on Mike. The `fix` rulings are in the plan but no fix run is queued: `skulkr fix add <area>`
spends money, so ask first. What `question ls` still lists is the triage drain's to read first; it
leaves new questions for him as it goes. Commits are on local `main`, not pushed.

**The skulkr dashboard, done** (Mike, same day: "nothing on any tab has gotten an update in ~10m"; "use a separate websocket though. i don't
want to be tied to vite"). Four tabs used up the browser's six connections. Each page now holds one websocket at `api/live`. It is merged
to skulkr's local `main` (`ac6cac43`), not pushed, and running on :5214. The `dashboard-socket` worktree and branch in `~/src/skulkr` can go
once he is happy with it.

- **Seen working on the real server:** map pushes for blits, and a `scour` `changed` push for astv.
- **Restart the dashboard only under his `msb` account:** `CLAUDE_CONFIG_DIR=~/.claude-msb emilia up dashboard -- npm run dev`, in
  `~/src/skulkr/dashboard`. The drains follow the account it starts as (`~/.local/state/skulkr/dashboard.json`). A restart from a `pw`
  session moved them to `pw` for five minutes, and jobs started then ran on it; Mike has been told.

## 2026-12-24 — 3.1.1 is out, and `fling-and-stages` is in `main`

**Released:** 3.1.1 and its four companions, all on npm. No benchmark row is slower than 3.1.0 (`bench/runs/2026-12-24-*`).

**Merged since, not released:** `core.fling` D86 and D92, `apps.playground.blits.load` D177, and `apps.playground.blits.stages`
D14, as recommended to Mike and approved by him. All four are ruled fixed. The fling changes behave differently, so the next
release is a minor; `CHANGELOG.md` has them under `## Unreleased`. The merge (`9f15ea7ae`) passed the full suite, typecheck,
lint, and playground smoke on the fleet.

**`scripts/release.mjs` reports the companions released early:** it waits for the engine to appear on npm, but not for them.
blits-rapier 0.9.2 took some minutes to show.

**Releasing can stop partway without anything being wrong.** The WebGPU job lost a race for a node's one browser slot (`403
Forbidden: ... busy with browser job`), and later a commit met another git process's `index.lock`. Rerun it; if it left version bumps
uncommitted, restore those files first, as it wants a clean tree.

## 2026-12-24 — landings, and GitHub's two checks

**Mike asked** (2026-12-24, in order): "it looks like a bunch of changes are waiting to land in skulkr", "look into 428",
"what next?", and "we should also push main after we merge". All of it is done. The number it moved is the fix batches
waiting to land: `git branch --list 'batch/*'` prints none when nothing waits.

- **Landed:** fix runs 529 and 530 (530 carries 461's fixes). An empty, dead `.git/index.lock` had blocked every landing.
  428 had landed on 2026-12-22; its leftover branch was a failed first try.
- **A kept `batch/*` branch may already be in.** Before calling one unlanded, read `.landing` in
  `~/.local/state/skulkr/blits/scour/fix-<N>/record.json` and run `git cherry main <branch>`.
  `skulkr fix land <area>` lands a run's newest branch again.
- **Landings move local `main` only** (`git.push: false`), and GitHub's `main` can gain a commit meanwhile: fetch before a push.
- **Site** had failed since 2026-12-23, and **Smoke** failed now and then. Both faults were in the checks, not the demos or the
  engine: `6b5814c41` and `2ac5dc26b` say what each was. Read both runs after a push (`gh run list -L 4`).
- **Next:** the fix queue still holds small areas, core.marks.listed first (`skulkr fix ls`; the drain is not running, and
  a run spends money, so ask before starting it). core.gpu.table D21 has since been ruled on.
- **Open, not started:** two moderate Dependabot alerts on `minimatch` in `package-lock.json`.
- **Not this repo's:** Mike says onto's failed landings, fixes 83 and 99, are "covered elsewhere".

## 2026-12-22 — current work

Before 3.0.0, a v2.0.0-against-HEAD A/B read HEAD 1.01–1.05× on six rows, all inside shared-node noise
(`bench/runs/2026-12-21-v2.0.0-vs-37c_b14-confirm.txt`); Mike chose to release over a solo bisect of that 2%.

- From 2026-12-21, maybe still open: cards q80–q88 on the "Scour rulings to make" artifact
  (https://claude.ai/artifact/LPoD5q9KPHGmNDNksDoVAd, answers in its `answers` collection).

skulkr's dashboard suite failed on one fleet node (`pref.ramp is not a function`, a stale
linked library there, likely); unverified on another node.

**Bench tooling this session:** `bench/rev.sh` and four scripts copy the tree with one `tar -T` (xargs split it at 5,000
files and broke every A/B naming `.`); `bench/bisect.sh` takes `BISECT_BENCH=start.mjs`. Write a run's log outside the
tree (the scratchpad) while `onto do` syncs, or the upload hashes a file that is still growing and fails.

## The 2026-12-16 batch

Batch logs and
scripts are in `.playwright-mcp/batch-2026-12-16/` (gitignored), called `B` here. Speed against 1.11.0, with
causes, is in `bench/README.md`, "Regressions since v1.11.0".

**Next:** consumers move to 3.0. weasel's `main` has; on npm its animator's peer is still `^1.11.0`,
which blocks any repo that installs it from npm. In this repo a root override stands in (`docs/TODO.md`).

**Settled:** `mix.timing` stays (Mike: "ok do that"). Every read the batch changed was judged a
correction, but three of 4,000 `project` scenes have since turned up that 1.11.0 read right; they are in
`docs/TODO.md`. `project` missing a child in the frame a seek starts it is not a bug: it shows a frame as
first read (`B/repros-4/proj.mjs`). The fuzz for the `keep` seek fix is in `B/keep-seek-fuzz/`; each
file goes in `test/` to run, with `R2OUT` naming its output.

**Fleet rules:** prefix every fleet command with `B/turn.sh`, which holds blits to two slots. Send a
commit with `onto do --ref <sha> --kind test`, plus the `--task`, `--about`, and `--expect` it asks for; the gate goes as `-- bash -c "$(cat B/gate.sh)"`. `msb-uai` refuses
work 01:00 to 09:00. A hook refuses `tsc`, suite scripts and more than one test file per command on this
machine.

Decisions not in the code:

- **The fade rule is settled when a voice opens** (`openWaiting` in `voice/records/held.ts`): was its
  start still ahead? Two other ways were tried and dropped. Setting it as the start later moves made the
  answer depend on whether a subject had been read (hardening seed 118), and changed what earlier frames
  read back. A voice that opens with its start already behind it fades from that start, as before, so a
  change at the very time it opens can still move its fade.
- **`dt` is 0** for a subject first read while it holds its first frame (Mike, "ok do that"). It also
  turns a finite negative into 0 where a later ramp turns the voice forward; its reviewer judged that
  the same hold.

**For Mike:** what the clock bound gives up is in `docs/decisions.md` (left to the agent); he hasn't
looked it over. The rest of his questions: `grep -n '\[maintainer\]' docs/TODO.md`.

## State

- `main` at `git@github.com:orochi235/blits.git`, public. Released 2026-12-24: engine and blits-panel
  3.1.0, blits-quarks 0.19.1, blits-tone 0.14.1, blits-rapier 0.9.1.
- `npm run release -- <version>` (`scripts/release.mjs`) releases the engine, then the panel at the
  same version and each companion, one tag at a time, waiting on each run; a rerun resumes from the
  first missing tag. Before tagging the engine it runs `test:gpu` on a fleet node onto picks (CI has no
  GPU); `--no-gpu` skips it when the fleet is down. release.yml runs the check once and sets
  `BLITS_CHECKED` so `prepublishOnly` skips it; a publish by hand still checks.
- `npm run check` is lint, typecheck of `src` and `test`, then the suite. It does not typecheck the
  site; `.github/workflows/site.yml` does, on every push to `main`, then deploys to
  `michaelbaker.tech/blits/`.
- Consumers on blits: klieg, wod, sherpa (through klieg, one deduped copy), magicsmoke, astv,
  blinken, weasel, portfolio, agnew, each pinning its own version.
- `.worktrees/.spare-*` are skulkr's reusable worktrees, not clutter; one can show as dirty from
  skulkr's own `.skulkr/` scratch.

## Traps

- **A test or script that reads `src/` by directory must recurse**; `src/` has folders now
  (`test/owners.test.ts` silently stopped seeing files until it did).
- **The CI lint (`biome check .`) stops on "nested root configuration"** while a `.worktrees/`
  checkout with its own `biome.json` exists; lint the directories by name meanwhile.

- **`test/owners.test.ts` refuses a module-level `let` only.** A `const` array written in place, and scratch held on a
  voice or a mix, can still be shared by mistake; a call that may run a callback borrows from `src/nest.ts`.
- **A voice's clocks** (`src/engine/time/stints.ts`, searched in `map.ts`):
  - A record starts over at a rebuild or a seek landing short of its time. From there its first forward crossing counts, and a
    clock entered already past it is dated where it would have read it. A voice waits for its start only until it first opens.
  - A ramp's turn applies from where it turned but is written at the next frame, so a stint's `from` can come before its `since`.
  - `test/fixtures/store-2.0.0.json` was written by the published 2.0.0, through `store-scene.mjs`. Don't regenerate it from
    this tree. It has too few writes for 2.0.0 to let any clock go; `old-clocks.test.ts` covers that by hand.
- **`test/hardening/crossings.test.ts` and `back.test.ts` hold their known failures exactly**, so a fix has to take its
  own off. `test/hardening/trim.test.ts` checks a trimmed list against a whole one.
- **Comparing bits:** force the build (`npx tsc -b --force`), or `same.mjs` can load a stale `dist`. The job that runs all six
  settings is `B/same-all.sh`; set the base commit in it. `same-trim.sh` in the ledger folder runs it, then 2,000 seeds of the
  trim fuzz. `bench/same.mjs` never runs a mix back or asks `when`; `B/transport-same.test.ts` does: copy it to `test/`, and the
  base commit's `src` to `zz-base/` at the root, and run it with `PROBE_OUT` naming a file.

- **Never tag a release without the owner saying "release".**
- **`npx vitest` hung on this laptop** with no output (seen 2026-11-27); one file at a time ran
  fine on 2026-12-03. A hook refuses more than one file here, so send those to the fleet.

- **`onto test` runs the suite only, not lint**, and release.yml lints before it publishes, so an
  agent's unformatted file stops a release. Run `npx biome check .` on a merge before calling it
  done (a 1.3.0 publish run failed on four bench JSON files, 2026-11-12).
- **A companion that starts calling a new engine export raises its `@msb235/blits` peer floor in
  the same change.** The release checks only that a range takes the new engine, not that it leaves
  out engines too old to run the package; quarks, tone and rapier shipped calling `bind` on
  `^1.0.0` and `^1.1.0` (fixed 2026-11-21).
- **`npm run typecheck` on a fleet node can fail with TS6305** ("output file … has not been built
  from source file") on the companions: the node's root `dist` build is judged current when it is
  not. Send `sh -c 'npx tsc -b --force && npm run typecheck'` instead (2026-11-23).
- **WebGPU tests need a real browser**, so `onto test` leaves them out. Send them with
  `onto do --kind test --gui -- sh -c 'npx playwright install chromium && npm run test:gpu'`; any
  node works once it has the full Chromium (passed on msb-uai, 2026-12-08).
  `site/scripts/panel-check.mjs` needs the same, plus a site build.
- **Explainer source imports relatively, through `@brand/*` or `@pg/*`, or from a package**, and blits
  only as `@msb235/blits`, the alias reaching the public entry alone. `sourceFiles`
  (`site/src/components/sourceFiles.ts`) throws on anything else, so the site build stops on it.
- **A stale served vocabulary page has overwritten `docs/vocabulary.picks.json` before.**
  `git diff` it before trusting it. Run semanticore at its `main` HEAD; `0c1df0c` is the last build
  known to render the sheet.
- **Public renames go through a deprecated alias** that warns once a mix, kept for one release and
  removed in the next (`locus` → `role` set the pattern).
- **Methods run per subject are installed on the prototype** at the foot of `mixer.ts`, `lanes.ts`
  and `motions.ts`; as plain functions they cost up to 9%.
- **The panel's scrub slider is a React input**: in a headless browser, set it through
  `HTMLInputElement.prototype`'s `value` setter before dispatching `input`; a plain `value =` is
  ignored.
