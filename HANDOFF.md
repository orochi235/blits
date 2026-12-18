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

## Scour optimizations — current work

**Mike asked** (2026-12-17, 19:03): "we should be getting some new todos around scour optimization. let's pick those
up". Then: "the goal is systemic fixes, not band-aids. just to be clear". So each entry ends with the structure that
made the defects gone, and where possible a test that refuses its return, not a helper plus patched call sites.

The entries are in `docs/TODO.md`, "Scour optimizations from the defect read of 2026-12-17". Their counts are keyword
hits and nearly every cited defect is already fixed, so confirm the structure in the code, and read the cluster's
causes in `docs/audits/defects/*.jsonl`, before designing. The number to move is the count of open entries:
`grep -c '^- \*\*\[scour\] \[' docs/TODO.md`.

**Done:** the patch context (`Setting`). `checkPatch` plays a patch in a real mix, and settings are made only in
`src/engine/voice/setting.ts` and `sample-setting.ts`, which `test/owners.test.ts` enforces.

**Current:** "Turning a time back into a mix time is written six ways". Mike, 2026-12-17, approving the design
(`docs/superpowers/specs/2026-12-17-one-time-map-design.md`) with the two changes proposed to him: "yes". The changes:
the spec admits what is still broken, and the 22 failing fuzz scenes are test cases.

- **Steps 1 and 2 are done** (plan: `docs/superpowers/plans/2026-12-17-one-time-map.md`). Every inverse of a voice's
  clock is in `src/engine/time/map.ts`, and `test/owners.test.ts` refuses one elsewhere. Results match the old code to
  the bit, and no benchmark row is significantly slower (`bench/README.md`, "Comparing two builds").
- **Step 3 is past half built on branch `clock-list`, in `.worktrees/clock-list`:** one list of the clocks a voice was
  given (`voice.stints`, `src/engine/time/stints.ts`). Build the rest without further approval prompts. The branch's copy of
  `docs/superpowers/plans/2026-12-17-one-clock-list.md` is the plan; its ledger, with every ruling made, is
  `.superpowers/sdd/2026-12-17-one-clock-list/progress.md` in that worktree.
  - **Done:** tasks 1 and 2. In task 3, every query is on the one search in `map.ts`: `crossing`, `lastRunBack`, `originOf`,
    and `endReached`, which replaced `keptEnd` and `endOrigin`. The old walks are gone, but for `localOrigin`, `backFrom`, and
    `readingIn`, which `ownerZone` (trimming) uses until task 4.
  - **Task 3's scenes are judged.** The number to move was the scenes that differ from the old build by
    `judge-scene.sh <sha> <n>` in the ledger folder (`grep -c '^seed' judge<n>.log`): 70, then 30, now only corrections the
    traces bear out, each listed in the ledger. The last gate and judge are `gate18.log` and `judge18.log`; the gate should
    fail in two tests only, both task 4's, and maybe time out in a third (see **Next**): `test/engine/time/trim.test.ts`, "a child freezing after" (`prune` in
    `stints.ts` drops stints an origin needs), and `test/engine/time/origin.test.ts`, "keep the latest once there are more
    than MOST" (builds a voice with no `stints`).
  - **Two of the bugs found are older than this branch** and are fixed on it, so `main` has them until it lands: a change
    made in a sleep that a seek back ended counted from where the seek landed (`doze.ts`), and a taped call was made again at
    the wrong mix time after a `rate` written behind a seek back (`replay` in `tape.ts`). `base.patch` in the ledger folder
    gives the old build both, so the judge compares dates alone; remake it if `src/engine/history` or `time/transport`
    changes again.
  - **Next:** task 4, whose trimming should also bring the speed back. `test/hardening/trim.test.ts` takes about 140 s on
    `teitou` where it took 15 s at `7da35e5f4` (`gate6.log`), as each query walks an untrimmed list. On a slower node it
    passes its 180 s limit, as in `gate18.log` on `msb-uai`: a timeout, not a wrong date. Don't run it on this Mac.
  - **Task 4's design** is the last "Task 4 design" line in the ledger. Nothing of it is written.
  - How `originOf` works: a record starts over at a rebuild or a seek landing short of its time. From there its first forward
    crossing counts, and a clock entered already past it is dated where it would have read it, no later than the entry. A voice
    waits for its start only until it first opens; once begun it plays wherever its clock reads. The moment it opened
    (`openedAt`) is not the date `startedAt` gives.
  - Tools in the ledger folder: `trace-scene.sh <sha> <n> <owns seeds> <all seeds>` shrinks scenes on the fleet and
    traces the voices whose origins differ; `log-scene.sh <set> <seeds>` runs here and prints the first reads that differ,
    projections included. `origin-wip/` has the older `judge-origin`, `zz-shrink`, and `zz-one` tests. A fleet job ships
    uncommitted files too, so take `test/zz-*` away before a gate.
    In this worktree use absolute paths: a `cd` out of it sticks, and an edit then lands in `main`'s checkout.
  - **It can't land before task 4:** a voice with no owner has an untrimmed list until then, beside the trimmed `clocks`.
    A voice an old store paged out has `clocks` and no list until task 4's `fromPast`, so `crossing` misses its past.
  - `test/fixtures/store-2.0.0.json` was written by the published 2.0.0, through `store-scene.mjs`. Don't regenerate it from
    this tree.
  - **To check a commit:** the ledger folder's `launch.sh gate|same <sha> <n>`, in the background, logs to `gate<n>.log` and
    `same<n>.log` there. `same` shrinks each scene that differs from `7da35e5f4`. `judge.sh`
    there says which build reads a differing scene as it plays without its round-trip mix seeks; its seeds, settings and
    base are written in it. A hook refuses `tsc` and more than one
    test file a command here. `t.sh <file> <log>` there runs one hardening test; a plain `vitest run` skips that folder.
- **Ruled:** a child's `seek` or `rate` written while its owner runs back holds (Mike, 2026-12-17: "ok, hold").
  Unbuilt; its own commit, since it changes what a frame shows. What the child reads once the owner turns forward past
  it is open (`docs/decisions.md`).
- **The tests that guard it:** `test/hardening/crossings.test.ts` checks the queries against what each clock read,
  and `test/hardening/back.test.ts` lists the scenes that replay or project wrong. Both hold their known failures
  exactly, so a fix has to take its own off, and step 3 should empty most of the first.
- **Comparing bits on a node:** force the build (`npx tsc -b --force`), or `same.mjs` can load a stale `dist`. The job
  that runs all six settings is `B/same-all.sh`; set the base commit in it.

**Needs Mike:** the two `[scour] [maintainer]` entries (lifecycle phases; exclusive options as unions) change public
types. The lookup-table entry may build on the structural-rewind spec's declared fields; check how much is built.

**Landing:** work in a worktree, merge `main` in, gate that commit, and fast-forward. Several sessions commit to this
checkout, so ask them to hold while the gate runs. The gate can run as two fleet jobs at once, static stages and tests,
if both keep the `build` stage.

## The 2026-12-16 batch

**State:** 2.0.0 is released (2026-12-17), from the batch, the speed fixes and the 2.0 removals. Batch logs and
scripts are in `.playwright-mcp/batch-2026-12-16/` (gitignored), called `B` here. Speed against 1.11.0, with
causes, is in `bench/README.md`, "Regressions since v1.11.0".

**Next:** consumers move to 2.0. weasel goes first (`alpo bump blits` there): its animator's peer is `^1.11.0`,
which blocks any repo that installs it from npm. In this repo a root override stands in (`docs/TODO.md`).
`landed` is ruled (yes, it counts an unread subject) but not built.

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

- `main` at `git@github.com:orochi235/blits.git`, public. Released 2026-12-17: engine and blits-panel
  2.0.0, blits-quarks 0.18.0, blits-tone 0.13.0, blits-rapier 0.8.0.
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
