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
up". Then: "the goal is systemic fixes, not band-aids. just to be clear". On 2026-12-18: "do all the entries you can on
your own. do whatever is more correct for 1" (1 was what a held write does once its owner turns forward: it goes on).
On the two `[maintainer]` entries: "i'm ok with those changes as long as they make the engine more correct". And:
"in general, for engine projects, that should be the primary consideration", now in `CLAUDE.md`.

The number to move is the count of open entries: `grep -c '^- \*\*\[scour\] \[' docs/TODO.md`. Only lifecycle phases is left.

**In flight (2026-12-18):**

1. **Branch `scour-landing`** (`.worktrees/scour-landing`) merges four finished branches, each reviewed and gated alone:
   `scour-unions`, `scour-demo-harness`, `scour-retire`, and `scour-gpu-twins`. The combined gate on `0b236ac85` is four
   fleet jobs, logged in `/private/tmp/claude-501/s/987772669048/scratchpad/land/*-1.log`; every `STAGE` line has to end
   in 0. Then fast-forward local `main` to it. Don't push or release: Mike says when.
2. **Then benchmark it** against `3ce64667f`, alone on a node: `bench/start.mjs`, since option sets are now read at each
   cue and nobody has timed that, and the usual `frame.mjs` rows. `bench/README.md` has the method.
3. **Branch `scour-lifecycle`** (`.worktrees/scour-lifecycle`, off `0b236ac85`): an agent of the session of 2026-12-18 is
   building lifecycle phases, the last entry. If that session was cleared, look at the branch's commits and
   its spec, `docs/superpowers/specs/2026-12-18-lifecycle-design.md`, and go on from there. Review it, merge, gate, land.

**After that:** `lag` of a `level` on a weight replays to another value, in `docs/TODO.md` under Engine. It is an engine
bug that shows in the physics demo, so it comes before new features.

**Asked of Mike, not answered:** `fade({ subject: undefined })` now fades the whole voice, as `cue` reads an undefined
option. A subject lookup that finds nothing then fades everything. He was offered a throw instead.

**Worktrees:** `hold-writes`, `transport-stints`, and the four `scour-*` branches merged above can go once `main` has
`scour-landing`. `clock-list` is kept, as said below. The `/private/tmp` scratchpad is not kept for good.

**Done 2026-12-18**, each with a spec of that date in `docs/superpowers/specs/`: exclusive options are read once
(`test/option-readers.test.ts`), demos paint from the mix (`test/demos.test.ts`), a voice is let go of in one place
(`test/released.test.ts`), and the shader's math is compared with the CPU's in Node (`test/gpu-soft.test.ts`).

**Done:** the patch context (`Setting`). `checkPatch` plays a patch in a real mix, and settings are made only in
`src/engine/voice/setting.ts` and `sample-setting.ts`, which `test/owners.test.ts` enforces.

**Done:** "Shared scratch buffers and ambient context" (2026-12-18; Mike approved the design in chat: "ok"). A call that
may run a callback borrows its buffers and ambient values from `src/nest.ts`, and `test/owners.test.ts` refuses a module-level
`let` that isn't on its list, with a reason. The rule covers `let` only: a `const` array written in place, and scratch held on
a voice or a mix, can still be shared by mistake. Speed is in `bench/README.md` (`bench/nest.mjs`).

**Done:** "Turning a time back into a mix time is written six ways". Mike, 2026-12-17, approving the design
(`docs/superpowers/specs/2026-12-17-one-time-map-design.md`) with the two changes proposed to him: "yes". The changes:
the spec admits what is still broken, and the 22 failing fuzz scenes are test cases.

- **Steps 1 and 2 are done** (plan: `docs/superpowers/plans/2026-12-17-one-time-map.md`). Every inverse of a voice's
  clock is in `src/engine/time/map.ts`, and `test/owners.test.ts` refuses one elsewhere. Results match the old code to
  the bit, and no benchmark row is significantly slower (`bench/README.md`, "Comparing two builds").
- **Step 3 is done** (plan: `docs/superpowers/plans/2026-12-17-one-clock-list.md`). A voice keeps one list of the clocks
  it was given (`voice.stints`, `src/engine/time/stints.ts`), one search in `map.ts` answers every query over it, and
  `trim.ts` bounds it. Only those and `old-clocks.ts`, which reads stores 2.0.0 or before wrote, may build a stint.
  Every ruling made is in the ledger, `.superpowers/sdd/2026-12-17-one-clock-list/progress.md` in `.worktrees/clock-list`.
  It landed with the gate, the bit comparison, and 2,000 trim fuzz seeds clean, and no benchmark row significantly slower
  (`bench/README.md`, "Comparing two builds"). The worktree is kept for the ledger and its scripts.
  - A record starts over at a rebuild or a seek landing short of its time. From there its first forward crossing counts, and a
    clock entered already past it is dated where it would have read it. A voice waits for its start only until it first opens.
  - A ramp's turn applies from where it turned but is written at the next frame, so a stint's `from` can come before its `since`.
  - `test/fixtures/store-2.0.0.json` was written by the published 2.0.0, through `store-scene.mjs`. Don't regenerate it from
    this tree. It has too few writes for 2.0.0 to let any clock go; `old-clocks.test.ts` covers that by hand.
- **Step 4 is done:** the transport's clocks are turned around in `map.ts` too, and the owners rule has no exemption.
  `Pace` keeps its own list; the spec says why. 3,000 random transport scenes, run back and ramped through 0 among them,
  read the same bits as before.
- **Comparing transports to the bit:** `bench/same.mjs` never runs a mix back or asks `when`. `B/transport-same.test.ts`
  does: copy it to `test/`, and the base commit's `src` to `zz-base/` at the root, and run it with `PROBE_OUT` naming a file.
  `B/same-nest.sh` is the six-setting comparison with a base set in it.
- **The hold ruling is built** (2026-12-18): a child's `seek` or `rate` written while its owner runs back is listed as
  applying from -Infinity, so nothing it ran on before comes back. `test/held-writes.test.ts` checks it against a voice
  with no owner. Once the owner turns forward past such a write, the child goes on with it (`docs/decisions.md`).
- **The tests that guard it:** `test/hardening/crossings.test.ts` checks the queries against what each clock read,
  and `test/hardening/back.test.ts` lists the scenes that replay or project wrong. Both hold their known failures
  exactly, so a fix has to take its own off. `test/hardening/trim.test.ts` checks a trimmed list against a whole one.
- **Comparing bits on a node:** force the build (`npx tsc -b --force`), or `same.mjs` can load a stale `dist`. The job
  that runs all six settings is `B/same-all.sh`; set the base commit in it. The ledger folder's
  `same-trim.sh` runs it and then 2,000 seeds of the trim fuzz, and `launch.sh gate <sha> <n>` there sends the gate.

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
