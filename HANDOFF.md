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

## 2026-12-31 — the `Speed` section of the TODO, one entry at a time

**Mike asked** (2026-12-31) for the `Speed` section of `docs/TODO.md` in order: "yes to both, then continue". The first frame is merged, and
the `spans` row is done on `spans-row`, which **waits on his go to merge**. The next entry is "What is still slower than v1.11.0".
Each merge, push and release waits on its own go.

**`spans-row`** (2026-12-31, `.worktrees/spans-row`): `spans` 14.6 to 0.35 ms a frame. `laneOwnerWeights` (`src/engine/fold/weigh.ts`) walked every voice
under every owner for each subject read; it now starts from the voices naming the subject and goes up.
- The suite and hardening ran with the old walk beside the new one, throwing on any difference, and found none. Lint, types, bundles, the suite
  with lanes on and off, and hardening passed. `test:gpu` was not run; nothing in `src/gpu` changed.
- An agent reviewed the first commit and found the lanes it still walked; the fix for that, the second engine commit, has no review.
- Owners are now recorded child first. Where an owner's fade easing throws mid-read, a different owner keeps a stale weight until the next read.

**`first-frame` is merged and pushed, not released** (2026-12-31). Asked whether to have an agent review it and then merge it with the 5% goal
unmet, Mike said: "yes to both", and then "y" to pushing `main`. Neither go covers the next ones.
- A motion patch is found through `mix.playing` while a voice plays it, and filed weakly in `PlayedMotions` (`strays.ts`) only as it leaves. A
  voice's setting has accessors only where its patch has a `step`.
- `tweens`, `springs` and `fns` are still about 6 to 9% over 3.1.1, and the goal was 5%. The numbers and what is left are in the first entry under Speed.
- Types, the suite with lanes on and off, and hardening passed on `c8b25f034`; only comments, docs and benches changed after. `test:gpu` was
  not run; nothing in `src/gpu` changed.
- An agent's review ran about 7,800 random programs against `main` and found no difference. It did not cover blends, arcs, spans, the gpu side, or a
  callback that throws partway through a seek's replay.
- `bench/leave.mjs` times voices leaving. A tween that only reaches its end holds there and never leaves, so a bench of the end must fade.
- Time one thing on a node at once: suites sent out beside a timing run spoiled two of them. Wait for `onto status` to show the node free.

**`muted` on a voice (`kit` D102) is in `main`** (2026-12-31). The typecheck,
the suite with lanes on and off, and `test:gpu` passed on it, and frame cost is within noise of `main`
(`bench/runs/2026-12-31-muted-ab.txt`). No one but its author has reviewed it. The agent's calls are in `docs/decisions.md`, "What a
muted voice still does"; Mike hasn't looked them over.

**Released in 3.3.0 (2026-12-31):**
- `mix.playedSince` and quarks' exact step (`quarks` D32). What recording a step costs each sync wasn't measured, and no one but
  its author has reviewed it.
- A fix for a crash in 3.2.0: `@msb235/blits/show` throws when it is the first part of blits imported.

**In `main`, not released** (2026-12-31; a release needs Mike's go): `Kit` refuses a channel with no rest for a field
the pose always holds (`patch` D93). Breaking, types only. Lint, every typecheck, the suite with lanes on and off, `test:gpu` and the
bundles passed. Hardening passed too, but for `differential.test.ts` hitting its own 30 s limit on a busy node; that limit is now 180 s
and the file passed alone. No one but its author has reviewed it. Of the consumers, only weasel annotates channels as `Channel<V>` (about 15
places by grep), which may need `Resting<V>` when it upgrades.

Mike ruled "ok" to keeping a pose's promise of a rest (2026-12-31). Tests of a replacing color cast its channel to `Resting`, since a
voice always plays there; the playground's `Mixed` pose is optional throughout instead, as any of its rules may have no rest.

**In `main` and pushed, not released** (2026-12-31; a release needs its own go): `mix.waits` says what each placement waits on,
and the playground's Timing tab reads it, with `timingClock.ts` gone. Lint, every typecheck, the suite with lanes on and off, and hardening
passed. `test:gpu` was not run, as nothing in `src/gpu` changed. The tab was right in a browser on the `anchors` preset, playing, paused and stepped back. No one but its author has
reviewed it. The agent's calls are in `docs/decisions.md`, "What a placement waits on".

**Also pushed, not released:** `played-marks` (a start already played keeps its date in `mix.marks`) and `dep-alerts` (8 of
the 10 dependency alerts). Mike, 2026-12-31: "resume. yes to both merge questions". The full
check and the site build passed on the merge (`27a220f34`).
- Nobody but its author has reviewed `played-marks`, and Mike hasn't looked over its calls in `docs/decisions.md`, "A start already
  played keeps its date". Two nested-owner cases are pinned as `it.fails` and filed in `docs/TODO.md`; the start oracle has no ramps,
  paging, `project` or release running back.
- Reading `marks` each frame over 200 played children of an owner whose rate changes every frame costs 2.4x
  (`bench/runs/2026-12-31-played-marks-seeks-ab.txt`, `listed`): each start is searched for afresh, and could be kept until a seek.
- The two `minimatch` alerts stay open until `typedoc` takes a fixed version; dismissing them on GitHub is Mike's call.

**A bounded weight steps one frame as a subject comes back inside: merged and pushed** (2026-12-31, `ab9a27269`), not released. It also changes:
- With lanes off, a ball moved between two probes used to show in that frame. It is now taken at the frame's first probe or pull, by
  `takeBalls`, as lanes and the docs of `around` had it. This is what hardening seed 772 was.
- State a signal first kept on a lane after its handle was sought was thrown away in the same frame (`laneKept`), on `main` too.
- The agent's calls are in `docs/decisions.md`, "A bound changes what is read, not what a read is given". Mike hasn't looked them over.
- Two agent reviews (2026-12-31), the second of the first's fixes. The second's own two fixes, a parked voice's ball let go and a fill at rate
  0 told from an earlier probe, have tests in `test/bounded-reads.test.ts` and no review. What is left is in `docs/TODO.md`, under "by review".
- `test/bounded-steps.test.ts` holds bounded and unbounded, lanes on and off, to each other. `SEEDS=1250 FROM=1251` runs a part, so
  parts can run side by side.
- Lint, every typecheck, the suite with lanes on and off, hardening, the bundles and 5,000 seeds passed on `1bdba3785`; frame cost, timed before those two fixes, is within noise
  of `main` (`bench/runs/2026-12-31-bounded-steps-reviewed-ab.txt`). `test:gpu` was not run; nothing in `src/gpu` changed.

**3.2.0 went out on 2026-12-31** as a minor that holds breaking changes, as 3.1.0 was: Mike's call, over 4.0.0. He also had the
plain-cue slowdown fixed first. Cue plus first frame together were 10 to 15% over 3.1.1 in it; `first-frame` takes most of that back.

**Left by that release:**
- `keys` now copies the plain objects a stop holds, so weasel's animator hands an `interpolate` callback copies of its key values.
  The playground compared them with `===` and drew curves straight (fixed, `f35a2ca10`). Nobody has searched weasel for the same check.
- A shader fix can land without ever running on a GPU, as CI has none: the steep Bézier test failed from the day it was added
  (`3c4776281`) until the release ran it. Run `test:gpu` on the fleet before landing anything in `src/gpu`.
- The release bumps the lockfile to the new engine only after the engine is out, so whatever weasel's packages do differently on it
  shows first in the panel's run. That run failing leaves the companion tags on the wrong commit: move them, once npm shows none published.

**Known and not looked into:**
- `test:gpu` passes but logs two WGSL parse warnings, `struct member y not found`; whether `main` before `muted` did is unchecked.
- A child begun in `ahead` (`src/engine/mix/move.ts`) keeps a `rebuiltAt` set on the stand-in clock; no test shows that going wrong.
- `callbacks` seed 2988 is **not** fixed, only pinned to `peeks: 8`, which finds it.
- With lanes on, a mix nobody reads at all holds a finished voice until its next fill.
- Hits that a span's fit jumps a child past still play. Mike chose that a cue's `seek` skips the hits behind it, and was not asked about these.
- skulkr cannot record `apps.playground.blits.expr` D53 as fixed (`fa26a5869`): a repartition dropped the area, so `defect rule` finds no ledger.
- The idle-chain work had an agent's review on its first commit only.

## Waiting on Mike, or outside this repo

- Cards q80 to q88 on the "Scour rulings to make" artifact (https://claude.ai/artifact/LPoD5q9KPHGmNDNksDoVAd), from 2026-12-21, had no
  answer in its `answers` collection on 2026-12-31.
- What the clock bound gives up is in `docs/decisions.md` ("A voice's past clocks are kept whole only so far back", left to the agent);
  The maintainer hasn't looked it over. The other open questions: `grep -n '\[maintainer\]' docs/TODO.md`.
- skulkr's `dashboard-socket` worktree and branch can go once he is happy with the dashboard's websocket.

## Working with the fleet and skulkr

- **This laptop refuses** `tsc`, suite scripts, and more than one test file in a command: send them with `onto do` or `onto test`.
- **`onto do` needs** `--task`, `--kind`, `--about` and `--expect`, runs from the worktree it is sent from, and wants
  `--ref $(git rev-parse HEAD)` for unpushed commits. Write a run's log outside the tree while it syncs, or the upload hashes a file
  that is still growing and fails.
- **`msb-uai` refuses work** 01:00 to 09:00.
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

## The 2026-12-16 batch's scripts

Batch logs and
scripts are in `.playwright-mcp/batch-2026-12-16/` (gitignored), called `B` here. The fuzz for the `keep` seek fix is in
`B/keep-seek-fuzz/`; each file goes in `test/` to run, with `R2OUT` naming its output. The gate goes to the fleet as
`-- bash -c "$(cat B/gate.sh)"`, and `B/turn.sh` before a fleet command holds blits to two slots.

## State

- `main` at `git@github.com:orochi235/blits.git`, public. Released 2026-12-31: engine and blits-panel
  3.3.0, blits-quarks 0.21.0, blits-tone 0.14.4, blits-rapier 0.9.4.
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
  skulkr's own `.scour/` scratch.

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
