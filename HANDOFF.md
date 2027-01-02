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

## 2027-01-01 — hardening fixed, `main`'s slowdown partly fixed, both merged

**Mike asked** (2026-12-31), with the `Speed` section of `docs/TODO.md` named as next, starting with the first frame: "yes to both, then
continue". On 2027-01-01 he said "yes" to merging branch `v1-11-rows`, then "then stage the handoff". It is merged into local `main`.
He was told a push is a separate go, and has not given one.

Merging turned up two things wrong with `main` itself, both from scour landings after `0067d2175`. On 2027-01-01 Mike said "resume.
merge" (hardening), then "ok" to the slowdown as next, then "ok" to merging what was fixed of it. Neither was a go to push or release.

- **Hardening is fixed, and merged into local `main`** as `6b0905f0c` on Mike's go (2027-01-01). Hardening, the suite with lanes on and
  off, lint and the full typecheck all pass on that tree. Not run: `test:gpu`, any timing, an agent's review.
  - The causes were `a862bcbcc` (span refits), `667f9024d` (retarget samples) and `0c1b4ab69` (a ramp from rest). The last only
    exposed a fault a `rate` write already had: a voice kept its lane after losing its first pass.
  - The agent's call, in `docs/decisions.md` under "Stagger bounds and span placement": a longer stagger found by a read refits a span
    only where another child is still to start.
  - `callbacks.test.ts` takes minutes, so send it apart from the rest of hardening, split by test name with `-t`.
- **`main`'s slowdown is partly fixed, and merged** as `5e196bde7`. Hardening, the suite with lanes on and off, lint and the full typecheck
  pass on its code. Not run: `test:gpu`, an agent's review.
  - **`signal`'s slower reading after the fix was real, and a cure is on branch `signal-unboxed`, not merged:** next section. Then `fn`,
    which gained nothing.
  - The number is the median frame against v3.1.1: `bench/lineage.sh 7 v3.1.1 f7dcbbb3e <main's sha> -- signal:10000:3` with `FRAMES=1600`,
    tabled by `p50.mjs` below. Figures, and when it closes: `docs/TODO.md`, "still slower than 3.1.1".
  - Settled by count, so not to be tried again: `bd8d957c3` costs nothing, and the rest of the arithmetic check is there for a host that
    replaces a callback between two probes.
- **Then `fns`'s cue and second frame** against v1.11.0, not bisected: `BISECT_BENCH=start.mjs bench/bisect.sh`, whose header says how.

### In flight: branch `signal-unboxed`, checked out in the main checkout

**Mike asked** (2027-01-01, evening): "resume", which took up the `signal` timing above; then "make sure we make a note of that finding
somewhere", which is done in `bench/README.md` ("Whether V8 inlines `base` turns on what it inlined first"); then "hand off". He has not
been asked about merging this branch. Merge, push and release each need his go.

**What it does:** a lane reads a signal's weight through `laneBase` (`src/engine/fold/weigh.ts`), which passes no double and leaves the read
in `Lanes.arg`. Runs that boxed an extra number, 16 B a subject and voice, no longer do. It repeats the live part of `base`, and its
comment says to change both. `bench/boxes.sh` is new and counts the boxing; the counts are in `bench/runs/2027-01-01-signal-boxes.txt`.

**Checked on that code:** biome, the typecheck, the suite with lanes off (the kiosk test timed out on a busy msb-uai and passed alone), and
hardening's `callbacks.test.ts`.
**No result yet when this was written:** hardening without the callbacks file, and the suite with lanes on. Both had been sent; their logs are
`h-main.txt` and `suite-on.txt` in `/private/tmp/claude-501/`, and either is to be sent again if its log has no `Tests` line.
Not run: `test:gpu`, an agent's review, **any frame time**. That it allocates less is measured; that it is faster is not.

**Next, in order:**
1. Read those two logs.
2. Find the last box: one more number a subject and voice than v3.1.1's best, in every run. The heap profile puts it in `laneBase`. Two
   edits were sent and had not run (`lastbox2.txt`, same folder): write `signal(...)` and `mix.blended(...)` to `arg[Arg.BASE]` each in its
   own branch, in place of one `base` picked by a ternary; and read `mix.clock.now` for `mix.sampled`. The second is a probe only, as it skips
   the grid's rounding. The level no longer varies by run, so two rounds of
   `bench/variants.sh bench/box-variants.tsv signal:10000:3 2` show it. That file is untracked on purpose: the queued job reads it. Delete
   it after.
   By commit, all six runs are at the low level through `e178f7cb58` and all six high from `b28fa02478` (two boxes more, one of them `base`'s).
3. If an edit to `src` comes of it, run the suite with lanes on and hardening again.
4. Time `signal` on keiei as below, with the branch beside `main`. keiei had no fleet jobs on 2027-01-01 but was short of memory, and something
   outside the fleet held over half its cores; what, is not known.
5. Put the figures in `docs/TODO.md` ("still slower than 3.1.1"), then ask Mike about the merge.

**How to measure:**
- At `FRAMES=1600` a row's rounds are far steadier than at the default 300. Time on keiei (`--only keiei --quiet --max-cores 2`), once
  `onto status` shows it idle.
- To take a cost apart, count instructions: `bench/retired.sh` by revision, `bench/varcount.sh` by edit, either beside other jobs. One
  count under 1% is noise, and counts from two nodes don't compare.
- `.playwright-mcp/v1-11-rows/` in the main checkout (gitignored) has `p50.mjs`, which tables a `lineage.sh` output by median frame,
  `u.mjs <output> <rev> <rev>`, its rank test, and `inldiff.mjs`, which diffs what V8 inlined between builds from `bench/inltrace.sh`. In
  zsh pass revisions as an array: an unquoted `$P` goes through as one word.

**What `v1-11-rows` did:** `signal`, `spring` and `tween` came within 5% of 3.1.1 before `main` was merged in, and `bench/README.md` says why
`fn` stays at 1.08. An agent reviewed it and found one defect, a weight returning `undefined` read twice, fixed with a test.

**Scour priorities:** on 2027-01-01 Mike asked the agent to choose the priority 1 areas and set them. It set 18 in `core` by what a defect
there would cost (`skulkr priority ls`). At 1 an area keeps its place above a queue's cut, so a running drain may return to it.

**Everything under "Unreleased" in `CHANGELOG.md` is merged and not released.** A release needs Mike's own go.

**In `main` with no review but its author's:**
- `muted` on a voice (`kit` D102), `mix.waits`, `played-marks`, and `Kit` refusing a channel with no rest (`patch` D93).
- `mix.playedSince` and quarks' exact step (`quarks` D32), released in 3.3.0. What recording a step costs each sync wasn't measured.
- The second engine commit of `spans-row` (`588c86bf3`), which finds a subject's lanes by index; an agent reviewed the first.
- The last two fixes of `bounded-steps`: a parked voice's ball let go, and a fill at rate 0 told from an earlier probe.
- `first-frame` was reviewed, but not over blends, arcs, spans, the gpu side, or a callback that throws partway through a seek's replay.

**The agent's calls Mike hasn't looked over,** each a section of `docs/decisions.md`: "What a muted voice still does", "What a placement
waits on", "A start already played keeps its date", "A bound changes what is read, not what a read is given".

**Worth knowing of that work:**
- Where an owner's fade easing throws mid-read, `weightOf` can be stale for a different owner than before `spans-row`, until the next read.
- Reading `marks` each frame over 200 played children of an owner whose rate changes every frame costs 2.4x
  (`bench/runs/2026-12-31-played-marks-seeks-ab.txt`, `listed`): each start is searched for afresh, and could be kept until a seek.
- Of the consumers, only weasel annotates channels as `Channel<V>` (about 15 places by grep), which may need `Resting<V>` when it upgrades.
- The two `minimatch` alerts stay open until `typedoc` takes a fixed version; dismissing them on GitHub is Mike's call.
- `test/bounded-steps.test.ts` takes `SEEDS=1250 FROM=1251` to run a part, so parts can run side by side.
- `bench/leave.mjs` times voices leaving. A tween that only reaches its end holds there and never leaves, so a bench of the end must fade.
- Time one thing on a node at once: suites sent out beside a timing run spoiled two of them.

**Left by the 3.2.0 and 3.3.0 releases:**
- `keys` now copies the plain objects a stop holds, so weasel's animator hands an `interpolate` callback copies of its key values.
  Nobody has searched weasel for a `===` on them, which broke the playground's curves (`f35a2ca10`).
- CI has no GPU, so a shader fix can land without ever running on one. Run `test:gpu` on the fleet before landing anything in `src/gpu`.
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
  settings is `B/same-all.sh`, `B` being `.playwright-mcp/batch-2026-12-16/` in the main checkout (gitignored); set the base commit in it. `same-trim.sh` in the ledger folder runs it, then 2,000 seeds of the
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
