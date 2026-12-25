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

## 2026-12-24, latest — 3.1.1 waits on a benchmark, and `fling-and-stages` lands after it

**Mike asked** (2026-12-24): "go with your picks". The picks, as put to him: release 3.1.1 if the benchmark shows no
slowdown, and build D86, D92, D177, and D14 as recommended. He agreed 3.1.1 may go out first or wait; it goes first, so the
patch release holds only fixes.

1. **Read the benchmark.** 3.1.0 (`f31d1f839`) against `725768479`, 8 rounds, onto task `blits-ab-3.1.0-vs-725768479` on studio
   (job `f7997335`). Output streams to `/private/tmp/claude-501/s/429678906457/scratchpad/ab.txt`; `onto` has the job's log if that
   is gone. When it has finished, copy it to `bench/runs/2026-12-24-v3.1.0-vs-725768479.txt`, reduce it with
   `node bench/medians.mjs`, and add its rows to the ledger (`bench/README.md`, Rules). It covers `spans`, `churn^`, `churn`,
   `turnover^`, `tweens^`, and `role`. A drop with no projection outstanding pays a null check, and a cue that anchors or enters
   a span scans the mix's spans, so those are the rows to watch.
2. **Release 3.1.1 from `main`** if no row is slower (`npm run release -- 3.1.1`; its companions follow by themselves). A slower
   row goes to Mike first.
3. **Merge `fling-and-stages`** (worktree `.worktrees/fling-and-stages`, pushed) into `main`. Its `CHANGELOG.md` entries belong under
   a new Unreleased, not 3.1.1: expect a conflict there. They change behavior, so the next release is a minor. Then run the suite.
4. **Record the rulings**, each `fixed --in <commit>`: `core.fling` D86 and D92, `apps.playground.blits.load` D177, and
   `apps.playground.blits.stages` D14. `skulkr` is not on PATH: `node ~/src/skulkr/bin/skulkr.mjs scour rule`.
5. Settle t-1468 and t-1469 in kouhai.

**The branch is checked:** the full suite, typecheck, lint, and playground smoke pass on the fleet, and a real Chromium showed the
clicks, a drag from the rim, the dimmed keys, and mixed Hebrew text. Why each was built as it was is in its `docs/decisions.md`.

## 2026-12-24 — landings, and GitHub's two checks

**Mike asked** (2026-12-24, in order): "it looks like a bunch of changes are waiting to land in skulkr", "look into 428",
"what next?", and "we should also push main after we merge". All of it is done. The number it moved is the fix batches
waiting to land: `git branch --list 'batch/*'` prints none when nothing waits.

- **Landed:** fix runs 529 and 530 (530 carries 461's fixes). An empty, dead `.git/index.lock` had blocked every landing.
  428 had landed on 2026-12-22; its leftover branch was a failed first try.
- **A kept `batch/*` branch may already be in.** Before calling one unlanded, read `.landing` in
  `~/.local/state/skulkr/blits/scour/fix-<N>/record.json` and run `git cherry main <branch>`.
  `skulkr scour fix <area> --land` lands a run's newest branch again.
- **Landings move local `main` only** (`git.push: false`), and GitHub's `main` can gain a commit meanwhile: fetch before a push.
- **Site** had failed since 2026-12-23, and **Smoke** failed now and then. Both faults were in the checks, not the demos or the
  engine: `6b5814c41` and `2ac5dc26b` say what each was. Read both runs after a push (`gh run list -L 4`).
- **Next:** the fix queue still holds small areas, core.marks.listed first (`skulkr scour fix ls`; the drain is not running, and
  a run spends money, so ask before starting it). core.gpu.table D21 has since been ruled on.
- **Open, not started:** two moderate Dependabot alerts on `minimatch` in `package-lock.json`.
- **Not this repo's:** Mike says onto's failed landings, fixes 83 and 99, are "covered elsewhere".

## 2026-12-22 — current work

Before 3.0.0, a v2.0.0-against-HEAD A/B read HEAD 1.01–1.05× on six rows, all inside shared-node noise
(`bench/runs/2026-12-21-v2.0.0-vs-37c_b14-confirm.txt`); Mike chose to release over a solo bisect of that 2%.

**Mike asked** (2026-12-22): "have the questions in the queue been triaged? all questions should go through triage and
only the ones that don't have obvious answers should be kept".

- Ran `skulkr scour triage run` over the nine untriaged areas; it started a drain (`skulkr scour triage ls` shows
  progress; areas above the cut line are still to go). **Next:** once it finishes, read its new asks
  (`skulkr scour triage ls`, "triage asks a person") and rule every one a CLAUDE.md rule settles (correctness first; the
  demo rules) or a `docs/TODO.md` entry already covers (`filed --in`), with `skulkr-rule`. Keep only genuine calls of his.
- **Kept for the maintainer** (no rule settles them): core.fling D86 (pointer capture vs clicks),
  core.fling D92 (drag feel near `give`), core.fling D51 D93 (whether `checkPatch` walks a callable's data, reversing
  `b2fadb22c`). The ask list still prints the ones ruled by hand; `skulkr scour rule <area>` is what tells whether
  anything still awaits.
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
