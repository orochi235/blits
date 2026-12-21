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

## Skulkr triage and fix runs, 2026-12-21 — current work

**Mike asked** (2026-12-21): "let's do a skulkr triage pass", then "queue the fixes", then, on 22 triage asks ("all 22
need my input? that seems like a really high hit rate"), agreed to rule what blits' correctness rule settles and file
the redesigns, and then "add them to the decision artifact".

**Done:** the triage stage ran over all 21 areas that had something to triage (`skulkr scour triage ls --tenant blits`
now lists none). It ruled 106 defects itself; of its 22 asks, 8 were ruled under the correctness rule (recorded in
`docs/decisions.md`, Behavior and Site, 2026-12-21) and 5 filed as `[agent]` entries under Engine in `docs/TODO.md`.
The other 9 are cards q80–q88 on the "Scour rulings to make" artifact (https://claude.ai/artifact/LPoD5q9KPHGmNDNksDoVAd),
whose answers save to its `answers` collection (`db_list`). Record each answer with `skulkr scour rule <area> <ids> fix
--why "<his choice as the fixer's direction>" --tenant blits` (skill `skulkr-rule`), then drop the card from `OPEN` in
the page.

**Drain finished** (2026-12-21): 17 areas landed, fixes 396–403 and 405–414, about $35.50 in fix runs on top of $8.08
for triage. skulkr pushed every landing to `origin` (its `git.push` defaults to true); `skulkr.config.mjs` now sets
`git: { push: false }`, so later landings move local `main` only. Left over:
- Fix 404 on `core.time.owner` (D18–D20, D22, and D23) passed verification on `scour404-core.time.owner-b1`, but its merge
  conflicted in `test/lifecycle.test.ts` and skulkr's repair died on a stale `rebase-apply` directory (a skulkr bug).
  Land it with `skulkr scour land core.time.owner` or by hand, once Mike says.
- Still open: `core.time.trim` D3 and D6 (the fixer gave no verdict), 2 in `core.fling` (likely D40 and D41), 2 in
  `apps.playground.blits.stamps`, 1 each in `core.lanes.lane` and `core.time.owner`, and 4 in `core.time.map`.

**In skulkr** (`~/src/skulkr`, committed on `main`, unpushed): `da9e95c` makes `scour lanes --triage N` stick (the flag
was parsed and dropped), and `4d3e410` makes the triage brief rule by a rule in the project's `CLAUDE.md` before asking a
person. Three of 21 triage jobs first failed on "D… appears twice" in the model's reply; rerun, they recorded.

**Before releasing 3.0.0:** what the drain lands goes in Unreleased too, which it has, so it is ready for
`npm run release -- 3.0.0`.

## Getting ready to release 3.0.0 — current work

**Mike asked** (2026-12-18, about 20:00): "keep going. i want to get ready to release". Before that, on the scour list:
"do whatever is more correct", and "in general, for engine projects, that should be the primary consideration", now in
`CLAUDE.md`. He had it pushed on 2026-12-19. Don't tag or release until he says "release".

**The version is 3.0.0**, since Unreleased has breaking changes. `package.json` and `src/shared.ts` say so already; the
changelog stays Unreleased, and the companions stay on 2.0.0, until the release script stamps them.
`node scripts/release.mjs 3.0.0 --dry` prints the rest of the plan. The quarks and tone peer ranges take 3.x now, and the script's range check reads `||`.

**Done**, on top of every `[scour]` entry:
the lifecycle table covers every public object, the companions' too; `blend` refuses the spec fields it used to drop;
the changelogs say what broke. The `lag` entry turned out to be two things, both in `docs/TODO.md` under Engine:

- Not a wrong restore: a forward seek in one jump steps a follower once. Fixing it means replaying recorded input, a
  feature, so it was left out of the release (the agent's call).
- A real, older bug: a follower restored between copies steps too far in the first frame after a seek back. Left out
  too (the agent's call), since the short fix breaks a seek into the middle of a change. `every: 0` is exact.

**Gated and pushed.** Every stage passed: lint, typecheck, imports, the suite with lanes on and off,
hardening, bundles, the site build, the demo panel check, and WebGPU.

**The last breaking changes are in too** (Mike approved them 2026-12-18; `2026-12-18-breaking-types-design.md` in
`docs/superpowers/specs/`): kits refuse narrow channels, `cue` refuses a patch for other subjects, `setting()` asks for
what it promises, and `keys` refuses `handles` under `lerpBy`. Lint, typecheck, imports, bundles, the site build, the suite
with lanes on and off, and hardening passed again on it. The demo panel check and WebGPU were not rerun: only types and the
`keys` refusal changed, and the release runs WebGPU itself. Nothing else is parked for a major. Not tried: his apps
against the stricter types.

**Next:** his "release": `npm run release -- 3.0.0`.

**Worktrees:** `clock-list` is merged, and kept for its ledger and scripts in
`.superpowers/sdd/2026-12-17-one-clock-list/`: every ruling made is in `progress.md`.

**Landing:** work in a worktree, merge `main` in, gate that commit, and fast-forward. Several sessions commit to this
checkout, so ask them to hold while the gate runs. The gate can run as two fleet jobs at once, static stages and tests,
if both keep the `build` stage. A local hook refuses `tsc` and more than one test file a command, and refuses the whole
command, edits in it included.

## The 2026-12-16 batch

**State:** 2.0.0 is released (2026-12-17), from the batch, the speed fixes and the 2.0 removals. Batch logs and
scripts are in `.playwright-mcp/batch-2026-12-16/` (gitignored), called `B` here. Speed against 1.11.0, with
causes, is in `bench/README.md`, "Regressions since v1.11.0".

**Next:** consumers move to 2.0. weasel goes first (`alpo bump blits` there): its animator's peer is `^1.11.0`,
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
