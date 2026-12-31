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

## 2026-12-30 — work down the filed to-dos; what each placement waits on is next

**Mike asked** (2026-12-28, about 23:15), of a five-item list: "yes. work your way down that list". Items 1 to 4 are done. Item 5 is the
to-dos triage filed on 2026-12-27; the number it moves is `grep -c '2026-12-27' docs/TODO.md`. Everything built so far is on GitHub's
`main`. Merging and pushing each need Mike's own go.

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

**In local `main`, not released** (2026-12-31; pushing and releasing each need Mike's go): `mix.waits` says what each placement waits on,
and the playground's Timing tab reads it, with `timingClock.ts` gone. Lint, every typecheck, the suite with lanes on and off, and hardening
passed. `test:gpu` was not run, as nothing in `src/gpu` changed, and nobody has opened the tab in a browser. No one but its author has
reviewed it. The agent's calls are in `docs/decisions.md`, "What a placement waits on".

**A start already played keeps its date in `mix.marks`: NOT ready to merge.** An agent's review on 2026-12-31 found dates that are
right on `main` and wrong here. Branch `played-marks` in `.worktrees/required-rest`; merging, pushing and releasing each need Mike's own go.
- `markedStart` (`src/engine/time/started.ts`) dates it, through `startUnder` (`time/map.ts`). The calls made on the way are in
  `docs/decisions.md`, "A start already played keeps its date"; Mike hasn't looked them over.
- **Fix these next.** All are seeks of an owner, pinned as `it.fails` in `test/played-seeks.test.ts`; A to D pass on `main`:
  - A: `'played'` in `pickedClock` (`time/resolve.ts`) reads a mark on the clock in force before a seek, though its date was worked out on
    the one after. Also there, `t === markedStart(v)` takes another mark for the start where both fall at one time: pick by mark name.
    The review gave a case, not run and not pinned: owner at rate 0.5, child from 50 with `marks: { mid: 25 }`, synced every 2.5 to 120,
    owner sought to 200 at 100; a follower of `mid` starts at owner time 50, not 75.
  - B: `lastSent` (`time/map.ts`) starts at `opened` and stops on `since <= best`, so it drops a seek in the frame the start played.
  - C: `startUnder` takes its way from the clock at opening. It should come from the clock each seek landed on.
  - D: `openedAt` can date a start before it played, where an owner above is sought. The review thinks the fault is older, in `search`.
  - E: trimming moves the date by under 1 ms; `main` is far worse.
- Its fuzz found no wrong date from rates, ramps, turns or pauses, and nothing pruned from departures that a query could pick. It did not
  try paging, `project`, or a release running back. Nested owners sought twice still disagree with its oracle, not reduced.
- Stale once this lands: the comment at `test/time-map.test.ts` "It answers 125", and its entry in `docs/TODO.md`.
- **Frame cost** against `main` (`bench/waiting.mjs`, which gained the shapes `played` and `listed`; keiei, medians of the rounds in
  `bench/runs/2026-12-31-played-marks-ab.txt`, copied before the last round ended, onto job 763a32a7): `lone` 1.06×, `join` 1.05×, `next` 1.00×, `kept` 1.04×, `slewed` 1.02×, `played` 1.04×, `listed` 2.21×.
  `listed` reads `marks` each frame over 200 played children of an owner whose rate changes every frame. Each start is searched for
  afresh among the owner's past clocks; a played date changes only with a seek, so it could be kept.

**A bounded weight steps one frame as a subject comes back inside: built, unfinished.** The 2026-12-27 to-do, on branch
`bounded-steps` in `.worktrees/bounded-steps`, off `main`.
- A read outside the bound now counts as the silent read it stands for: `passOver` and `catchPassed` in `src/engine/fold/weigh.ts`, and
  `Per.LANE_BEFORE`, a new column, for a subject moved inside after a read in the same frame.
- Two older lane faults fixed with it: a refill at the same time un-confirmed a read (`stampFill`), so the next `dt` was too long; and
  the fill that found a weight keeps state started that state for subjects no probe had read (`unlessRead`).
- `test/bounded-steps.test.ts` compares bounded with unbounded over random programs: 2,500 agree with lanes and without. **With history,
  seeds 463, 751, 1559 and 1814 still differ** (`SEEDS=2500`; the suite runs 300). 751 also differs from the mix with lanes off
  unbounded, so part of it is another lane fault. Tracing scripts: `.playwright-mcp/bounded-steps/` in the main checkout.
- Left out of the random programs: a weight that keeps no state, after a seek. Its record holds only its last two read times, so its
  first `dt` differs by path, on `main` too. To be filed in `docs/TODO.md`.
- **Not done:** the changelog, `docs/decisions.md`, retiring the to-do, a review, and an A/B. The A/B matters: every lane read
  now does one more compare and store (`stampRead`), and `prime` calls out to `countRead`.
- The suite passes with lanes on and off, and so do lint and every typecheck. **Hardening fails one that `main` passes:**
  `test/hardening/lanes-ops.test.ts`, ops between probes, seed 772: at t=16, probe 4 reads `b` 1 with lanes on and 1.597 with them off.
  Making `passOver` do nothing clears it; `catchPassed`, `unlessRead` and `stampFill` are not to blame. `zz-772.test.ts`, with the
  tracing scripts, prints it and shrinks it with `SHRINK=1`: copy it to `test/`.

**Dependency alerts: fixed but for `minimatch`, waiting on Mike's go to merge.** The only branch that is ready. Mike, 2026-12-31: "also apparently we have 10 dependency
vulnerabilities to check". Read them with `gh api 'repos/orochi235/blits/dependabot/alerts?state=open'`. None is in a published package.
- Branch `dep-alerts` in `.worktrees/dep-alerts` clears `ws`, `js-yaml` and `domutils` (8 of the 10). A clean install, the site build,
  every typecheck and the suite passed.
- The two `minimatch` alerts stay: `typedoc` 0.28.20, the latest, calls `matchOne`, which is private in every 11, and the fixes are
  only in 11. It is a dev tool reading our own patterns. Waits on a `typedoc` release; dismissing them on GitHub is Mike's call.

**After that:** the `Speed` section of `docs/TODO.md`; the bounded weight was the last 2026-12-27 to-do.

**3.2.0 went out on 2026-12-31** as a minor that holds breaking changes, as 3.1.0 was: Mike's call, over 4.0.0. He also had the
plain-cue slowdown fixed first. Cue plus first frame together are still 10 to 15% over 3.1.1, filed in `docs/TODO.md` under Speed.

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
