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

## 2026-12-30 — work down the filed to-dos; `muted` is next

**Mike asked** (2026-12-28, about 23:15), of a five-item list: "yes. work your way down that list". Items 1 to 4 are done. Item 5 is the
to-dos triage filed on 2026-12-27; the number it moves is `grep -c '2026-12-27' docs/TODO.md`. Everything built so far is on GitHub's
`main`. Merging and pushing each need Mike's own go.

**Next,** in order: `muted` on a voice (`kit` D102), the exact step for quarks (D32), a rest on required channels (`patch` D93, breaking),
and what each placement waits on (`timing`).

**Before a release:** a plain cue costs about 1.6x what it did in 3.1.1 (`docs/TODO.md`, Speed). The fling changes in
`## Unreleased` behave differently, so the next release is at least a minor.

**Known and not looked into:**
- A child begun in `ahead` (`src/engine/mix/move.ts`) keeps a `rebuiltAt` set on the stand-in clock; no test shows that going wrong.
- `callbacks` seed 2988 is **not** fixed, only pinned to `peeks: 8`, which finds it.
- With lanes on, a mix nobody reads at all holds a finished voice until its next fill.
- Hits that a span's fit jumps a child past still play. Mike chose that a cue's `seek` skips the hits behind it, and was not asked about these.
- skulkr cannot record `apps.playground.blits.expr` D53 as fixed (`fa26a5869`): a repartition dropped the area, so `defect rule` finds no ledger.
- The idle-chain work had an agent's review on its first commit only.

## Calls made while merging, which no doc holds

The agent's, 2026-12-28 to 12-30. The numbers are skulkr fix runs.

- **Idle chains:** a finished voice stays until a frame of reads has gone by since it ended. Taking it out at once cost `swap` 5.6% and
  `swapkeys` 6.2% (`bench/runs/2026-12-30-idle-chains-early-ab.txt`).
- **`weight-inputs`:** `assess` says `'held'` for a read back of a weight split into its inputs, as `main` has any weight over a ball since
  `0444142de`. Each `input()` call gives a signal of its own; the branch's "one signal for one function" is gone. `input()` of a weight
  that is split already is split too.
- A motion release or rewind goes by the clock it was made on, not its owner (938 over 945). A seek skips a patch only when another
  mix on the same clock plays it now.
- The debugger's detached transport shares the live one's clock (`shareClock`).
- An enter an arc holds where it has no active stays held through a fade begun in the hold (a fix to 937).
- `main`'s easing, remap, stretch and path code stands over 940's, which fixed the same defects.
- 922: `main`'s code stands for every `answers`, `reads`, `mirror` and `met` defect both fixed; only its `core.gpu.side` D67 to D74 came
  in. After a seek back, a GPU answer standing at that frame wins over a later CPU meeting. 922 dropped the CPU record for any
  targeted voice on a GPU mix; here it goes only where the GPU holds an answer (`gpuAnswered`).
- A fade set for the very time an arc ends never begins (`main`, `core.marks.arcs` D95), so 937's test fades just before the end.
- 916: a host timestamp already past goes by the pace's offset, one to come by the drive's (`hostTime`). `main`'s drive landing and
  announcement dating stand. A held drive lands each numeric edge once.
- 916 also ended a voice at once when its owner's clock turned back short of the voice's `out`. It now plays until that clock runs back
  past its start, as `main` had it and `timing` says. An `out` dated by something the clock did read, as an announcement, keeps
  916's date.
- 763: the score refuses a drag that leaves a clip too short to reach the `in` another clip waits on, since blits then gives no `in` and
  the waiting clip never starts. `apps/playground/test/scorePreview.test.ts` was changed for it; Mike was told and has not objected.

## Waiting on Mike, or outside this repo

- Cards q80 to q88 on the "Scour rulings to make" artifact (https://claude.ai/artifact/LPoD5q9KPHGmNDNksDoVAd, answers in its
  `answers` collection) may still be open, from 2026-12-21.
- weasel had two stranded fix runs, 2413 and 2414, both `prefs-kernel`. Mike was told; nobody has been asked to land them.
- skulkr's `dashboard-socket` worktree and branch can go once he is happy with the dashboard's websocket.

## Working with the fleet and skulkr

- **This laptop refuses** `tsc`, suite scripts, and more than one test file in a command: send them with `onto do` or `onto test`.
- **`onto do` needs** `--task`, `--kind`, `--about` and `--expect`, runs from the worktree it is sent from, and wants
  `--ref $(git rev-parse HEAD)` for unpushed commits. Write a run's log outside the tree while it syncs, or the upload hashes a file
  that is still growing and fails.
- **Give vitest its file before `--disable-console-intercept`,** which otherwise takes the path as its value and runs the whole suite.
- **`BLITS_HARDENING=1` runs only `test/hardening`,** so a file named outside it is skipped without a word.
- **`bench/ab.sh` with `AB_EACH=1` and no rows named** measures nothing and exits 0.
- **A test that a `WeakRef` was collected must use the mix after the collection,** or the mix itself is collected and the test passes on
  broken code.
- **From a `pw` session, name the account:** `skulkr fix drain --account ~/.claude-msb`. The dashboard restarts only as
  `CLAUDE_CONFIG_DIR=~/.claude-msb emilia up dashboard -- npm run dev`, in `~/src/skulkr/dashboard`, since the drains follow the account
  it starts as.
- **`skulkr fix add <area>` and the drain spend money:** ask first. `skulkr fix ls` says a queue is paused only on its last line.
- **Landings move local `main` only,** and GitHub's `main` can gain a commit meanwhile: fetch before a push, and read both runs after one
  (`gh run list -L 4`).
- **A kept `batch/*` branch may already be in.** Read `.landing` in `~/.local/state/skulkr/blits/scour/fix-<N>/record.json` and run
  `git cherry main <branch>` before calling it unlanded. An empty, dead `.git/index.lock` once blocked every landing.
- **Releasing can stop partway without anything being wrong:** the WebGPU job lost a race for a node's one browser slot, and a commit met
  another process's `index.lock`. Rerun it; if it left version bumps uncommitted, restore those files first, as it wants a clean tree.
- **`scripts/release.mjs` reports the companions released early:** it waits for the engine to appear on npm, but not for them.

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
  3.1.1, blits-quarks 0.19.2, blits-tone 0.14.2, blits-rapier 0.9.2.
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
