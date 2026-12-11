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
| The site, the playground, the panel, the DevTools extension, each companion | their own README |

## Engine bugs batch B, in flight on `todo/engine-bugs-b` (2026-12-11) — delete this section at merge

Worktree `.worktrees/todo-engine-bugs-b`, branch `todo/engine-bugs-b` (node_modules is a symlink to
the main checkout's, gitignored). Mike's words, 2026-12-11, to six sessions: "can we implement that
todo? and any others that are ready?", treated as gogogo. The brief: take each entry by its bold
title in `docs/TODO.md`, fix it, test only what pins relied-on behavior, lint and typecheck, send
tests to the fleet (onto; hooks refuse local suites and local `tsc`), commit with its TODO entry
deleted and a CHANGELOG line under Unreleased › Fixed. An entry needing an unrecorded API or
behavior call, already done, or not reproducible becomes a `[maintainer]` entry with a
recommendation instead. Then rebase onto main (resolve TODO/CHANGELOG conflicts yourself), rerun
the scoped fleet tests, `git -C /Users/mike/src/blits merge --ff-only todo/engine-bugs-b`, exit and
remove the worktree, delete the branch. No push, no release. Stage explicit paths only.

Done (see `git log main..todo/engine-bugs-b`): `metSeq` (pack fix; lane cases filed as a question),
`mix.redone` (stamped with `voice.seekJumps`), the 2026-11-24 suspicions (`Along` gaps fixed; the
pending-backward case filed as a question), the Probes pin (moved to `probeOther` on the head; A/B
in `bench/runs/2026-12-11-probe-other-ab.txt`, no change), the held drive (filed as a question).

Left, in TODO order: "A live subject's send page can overwrite an earlier life's row in the same
frame" (says land with or after D16), "A drop's `Masked` store nests one wrapper per projected
stage", "A drop made under a debugger hold behind the tape's end replays as \"not on this
transport\"", "A span fit that throws leaves an already-adopted child with no handle", "A mix that
joined on a branch a later call replaced stays on the transport for good".

Traps: `npx vitest run <one file>` locally is allowed; several files go through
`onto do --kind test --task <t> --about <why> --expect 3m -- node_modules/.bin/vitest run <dirs>`.
Typecheck: `onto do --kind typecheck ... -- sh -c 'npx tsc -b --force && npm run typecheck'`.
A record put back by a seek back is restored lazily, at its first read (`Restored`), not at the
seek. Scratch tests go in `test/scratch/` and are deleted before committing.

## Next up (2026-12-11, late) — read first

Mike said "ok gogogo" (2026-12-11) to building `grid` end to end; the engine and panel are merged
(500947b53, full fleet suite green). What remains of that run, in order:

1. ✅ **Documented and demoed `grid`** (`f6989531c`): frame-loop guide section with the live comparison, Time explainer grid control.
2. ✅ **Triaged the new skulkr defects** (2026-12-11): 13 ruled (10 fix, 2 filed, 1 fixed, rapier D49 and D58 as docs-only fixes). Fix queue now holds quarks, rapier.frames, rapier.physics and site.src.api.
2b. **Six sessions are working the ready `[agent]` TODO entries** (opened 2026-12-11 at Mike's ask),
   each in `.worktrees/todo-<name>` on branch `todo/<name>`, fast-forwarding `main` when done:
   engine-decided, engine-bugs-a, engine-bugs-b, playground, companions-site, speed. Their prompts
   list the entries; the Speed and gpu measurement entries beyond the three in `speed`, and the
   cross-repo ones (the five timeline libraries, magicsmoke's `carry`), were not assigned.
   **companions-site is merged and its worktree removed** (full fleet suite green after the merge).
   Mike then took its recommendations (2026-12-11, "take your recs"): `norm` channels wear the
   `last` funnel (ef88ab069), and two TODO entries became `[agent]` work, each a new engine API
   whose name is Mike's (propose names first): **"blits-rapier: crossfade kinematic goals through a
   new fold rule"** and **"Keep focus-settle fades off the tape"**. blinken 89597ee
   (`MarqueeOptions.history`) is committed in `~/src/blinken`, unreleased and unpushed; the site
   doesn't need it.
3. ✅ **Owed rulings recorded** (2026-12-11): D39 and D46 `fix`, D50 filed for 2.0.

Decisions from 2026-12-11 not in the code: `grid` was named over `snap`/`frames`/`quantize`; an
ambiguous grid is an error (Mike: "error if it introduces ambiguous behavior"); grid is a
rounding layer, writable like `rate`, steps follow the quantized gap (no `stepMs` coupling);
host-call stamps on voices use the quantized time (my call under gogogo — a cue between grid
points shows from its cell's start; reversing it means exact stamps and a visible jump on handle
rate writes without history); grid writes after a seek back keep the tape ahead, as rate writes do.
The site's spin work (14274196a, ba13c4fd6, ebe6b5eec) left TODO entries; the logo's are done.

## The three entries engine-decided filed, approved (2026-12-11, late)

Mike, 2026-12-11, after the engine-decided session filed three `[maintainer]` questions with
recommendations: "ok continue with those ideas in a new tab". So build each as its
`docs/TODO.md` entry recommends (now `[agent]`):

1. **Owner running back**: port `b67c2209` (a child still to start leaves under an owner whose clock
   runs back) *together with* the mirror rule in `plays` (`src/engine/time/owner.ts`): under history
   a quiet child whose end is behind a clock running back counts as playing. Put new logic in
   `owner.ts`, not `src/engine/mix/move.ts` (already past 600 lines). The earlier port attempt
   (in engine-decided, reverted unmerged) put `leftUnstarted(child, t, now)` in `owner.ts` and
   one call in `visitOne`. Its tests from `b67c2209` go in `test/owner-backward.test.ts`. Then
   `test/place-edges.test.ts`'s two owner-backward tests and `apps/stress` timeline should pass;
   rewrite place-edges to reach a waiting child with a mix seek only where the decided behavior
   says it leaves.
2. **Re-evaluating seek**: `history: { seek: 'replay' }` beside the default `'restore'`; the cut is
   the oldest kept call, with the voices cued then copied whole; refuse on a transport and with a
   `store` at first; `horizon` reads the oldest kept call. Refuse at cue a patch with `step` or a
   motion; throw on a seek before the oldest kept call. Document on `Mix.seek`. It's a real
   feature: design the module split before writing.
3. **Keys `face`**: `face: { channel, along, offset? }` on `KeysOptions`, 2D, angle unit from the
   kit's vouched `turn` else degrees, keeps the last direction where the path stands still, stops
   that key `channel` throw; needs a tangent in `src/values/motion/key-path.ts`. Closes when
   weasel's SMIL import plays `<animateMotion rotate="auto">` as Chromium does (weasel is another
   repo; confirm Chromium's standstill behavior there).

Each lands as its own commit with a CHANGELOG line and its TODO entry deleted. Tests go to the
fleet (`onto do --kind test ... -- node_modules/.bin/vitest run <files>`); the hooks refuse local
suites and local `tsc`.

## State

- `main` at `git@github.com:orochi235/blits.git`, public. Released 2026-12-10: engine 1.10.0,
  blits-panel 1.10.0, blits-quarks 0.17.15, blits-tone 0.12.16, blits-rapier 0.7.15.
- `npm run release -- <version>` (`scripts/release.mjs`) releases the engine, then the panel at the
  same version and each companion, one tag at a time, waiting on each run; a rerun resumes from the
  first missing tag. Before tagging the engine it runs `test:gpu` on a fleet node onto picks (CI has no GPU); `--no-gpu` skips it when the fleet
  is down. release.yml runs the check once and sets `BLITS_CHECKED` so `prepublishOnly`
  skips it; a publish by hand still checks.
- `npm run check` is lint, typecheck of `src` and `test`, then the suite. It does not typecheck the
  site; `.github/workflows/site.yml` does, on every push to `main`, then deploys to
  `michaelbaker.tech/blits/`.
- Consumers on blits: klieg, wod, sherpa (through klieg, one deduped copy), magicsmoke, astv,
  blinken, weasel, portfolio, agnew, each pinning its own version.

## The logo on blinken (2026-12-10, evening)

- **Merged to `main`, unpushed:** the site's logo runs on `@msb235/blinken` 0.3.0 (pinned exact) and
  `site/vendor/bree` is gone. Pushing `main` deploys the site.
- **Dark-mode color differs from the vendored copy, and that's accepted** (2026-12-11): the dots draw
  paler than the old vendored logo; Mike compared both and prefers the new look. Nothing to fix.

## Perf after 1.10.0 (2026-12-10)

1.10.0 shipped still slower than v1.9.1 on most rows (table below). Mike: "keep fixing" perf.

- The number: each row's median ms and kB a frame against **v1.9.1**, from `node bench/lineage.mjs
  <run> kB` on a `--solo` run of `FRAMES=1500 bench/lineage.sh 5 v1.9.1 . -- <rows>`. The 25-row list
  is in the last run's header lines; newest run: `ls -t bench/runs/*v1.9.1-vs-* | head -1`.
- Done (`bench/README.md`, "Regressions since v1.9.1", one bullet each): relink scratch on the
  mixer, the lane signal's weight unboxed, record fields begun as NaN not undefined, `keyCopy`'s flat
  fast path. kB is now at v1.9.1's level on every row but `back` ×1.31, `blend` ×1.14, `seek` ×1.12,
  `glow` ×1.09.
- Also done: `relink`'s spare stub with `chain()` back to v1.9.1's size (`5b236ba4f`), `borrow`'s
  WeakSet as a stack, `remember`'s paused-frame search guarded (`e1f7d94ee`, untimed). Ms against
  v1.9.1 now (25 rows, teitou, `runs/2026-12-10-v1.9.1-vs-borrow-stack.txt`): most rows ×1.0–1.2;
  worst `keys` 1000 ×1.38, `churn` 1.32, `signal` 1.29 (was 1.08: re-run before chasing), `tweens`
  1.26, `weasel` 1.26, `keys` 10000 1.23, `glowb` 1.22. kB: `weasel` 1.19, `blend` 1.14, `seek`
  1.12, `back` 1.10, `glow` 1.09.
- Also done: `remember`'s guard timed (`seek` 8,516 → 7,819 kB, ms level), and the absent-channel
  checks (`f54dbdcaa`: `in` before `hasOwn`, rests compared by identity), ms ×0.89–0.94 on `keys`,
  `tweens`, `weasel`, `churn`, `glowb` and `probed`.
- Then `isFrozen` dropped for a caught first write (ms ×0.93–0.97 more). `hasOwn` stays on each
  array reuse; skipping it needs a cache of the last verified out object, held strongly.
- 25 rows against v1.9.1 at `f54dbdcaa` (teitou, `runs/2026-12-10-v1.9.1-vs-absent-checks.txt`,
  before the `isFrozen` change, worth ×0.93–0.97 more on array rows): ms worst `tweens` ×1.28,
  `keys` 1000 1.26, `probed` 1.25, `swap` 1.25, `churn` 1.24, `swapkeys` 1.22; kB `weasel` 1.19,
  `blend` 1.15, `tween` 1.10, `glow` 1.09, `back` 1.09.
- `signal`'s profile matches v1.9.1's function for function; its ×1.29 was likely noise.
- The four rows the 25-row run read worse after the batch were not: an interleaved A/B on teitou,
  `0bdb42fb` against `4b1416ad0`, read `tweens` ×0.90, `probed` 0.95, `swap` 0.97, `named` 0.94–1.02
  (`runs/2026-12-10-teitou-ab-0bdb42fb-vs-main.txt`). A single 25-row run swings ±5% a row.
- Next: the small-row creep with `bench/profab.sh v1.9.1 . <row>`. onto sends local commits as a
  file delta, so a sha not on origin can't be built on a node: compare against `.` (every bench
  script takes it now, via `extract` in `bench/rev.sh`). In zsh pass row lists as arrays: an
  unquoted `$rows` doesn't split, and `lineage.sh` then runs every row in one process.
- The usual cause so far: a field or local typed `number | undefined` (or begun as `undefined`)
  that a hot path writes doubles into is boxed on every write. Grep a culprit's diff for `undefined`
  first.

## Rest work (2026-12-02)

Keeping an open tab from soaking the GPU shipped in 1.8.2.

- Measured on teitou: `bench/runs/2026-12-02-idle-gpu-{before,after}/` (the site) and
  `bench/runs/2026-12-02-rest.json` (the engine). `site/README.md` and `bench/README.md` say how.
- The logo frame cap (30 a second) and idle time (30 s) are my calls, not the owner's.

## Source layout and skulkr areas (2026-12-06)

Mike, 2026-12-06 evening: "we need to make this project's skulkr areas much smaller", then, opening
`src/`: "holy shit this is a mess. we should be organizing our source much better".

- `src/` is `engine/` (mix, voice, subject, marks, time, history, lanes, fold, trace) and `values/`
  (motion, geometry, color), the big ones split again into topical subfolders of at most 10 files.
  Mike picked this two-level shape ("E") over a flat 12-folder layout, 5 coarse layers, and the
  import graph's own clusters; he weighed looks as much as coupling, since no layout keeps more than
  half the imports inside a folder. Entry points, `gpu/` and `types/` stayed put.
- Placed by doc comment against the import clusters: `due` at `voice/`'s top, `asked` in
  `voice/stagger/`, `owner`/`place`/`origin` in `time/`, `watch` in `mix/debug/`.
- Tests named for a source file sit beside it under `test/`; tests that reach only the public entry
  stay at `test/`'s top.
- skulkr: `maxFiles: 10`, `maxLines: 1000`, `minFiles: 3`, `chunkBy: 'imports'` (parts named for
  their hub file), `areaId` drops `engine/`/`values/`, `areasPerRound: 16`. skulkr's README
  "Cutting the areas" is the process for any repo, at Mike's ask.

## Scour fix runs and rulings (2026-12-06, night)

Mike's asks, in order: "yes, push. fix the whistle and do the fix run"; "hand-rebase the devtools batch
and then manually update the skulkr entries"; "let's also ingest all of the open skulkr questions and
answer whichever ones we can".

- Done: fix runs on devtools and fireworks landed (devtools batch 1 by hand, rebased and fleet-verified,
  its defects ruled `fixed` at their `main` commits, since the fixer's SHAs lived only in its clone).
  Every design-sized defect open then is ruled (`docs/audits/scour/rulings.jsonl`), mostly `fix`, which
  queues them for a fix run that has not run. The questions only Mike can answer are in `docs/TODO.md`,
  Playground ("Scour questions") and Companions (fireworks D14, D17).
- My calls over the ruling agents' proposals: the playground counts as a site demo (it mounts in the
  docs site), so App D21 is `fix` with `settle: false`; the ScoreLanes stories D9 is dismissed rather
  than copying the engine's anchoring into a story.
- The second ingest (2026-12-06, late) ruled every open defect through `core.lanes.crowd.sample`: 94
  `fix`, 5 dismissed, and three more questions for Mike in `docs/TODO.md` (`core` D1, `restored` D13, `unpage` D13).
  Overlapping fixes say so in their `why` (long-stagger f32 delays, the `Kernels.known` caches, pack-time
  turn direction, leaving expiry, the `Numbering` reach mask): a fix run should batch each set together.
- A third ingest ruled 64 more (59 `fix`, 5 dismissed) across lanes, marks, signals, motion laws, the
  transport's booking and the public types, and filed five more questions in `docs/TODO.md`.
- A fourth ingest ruled 83 more (75 `fix`, 8 dismissed) across the voice internals, the panel, quarks,
  rapier, and the site's explainers and live examples, and filed three more questions.
- A fifth ingest ruled 36 more (25 `fix`, 11 dismissed) across devtools, the mixer, placement, trace and
  the site's GPU grid and snippets, and filed two more questions (`place` D16, `types.voice` D4).
- A sixth ingest ruled 34 more (31 `fix`, 3 dismissed) across paging, voices, the API reference, the
  explainer kit's scenes, the site loop and logo, threshold-wipe and tone, and filed the logo-coupling
  question (`Home` D17 with `loop` D5, D15).
- Next: the delve is still filing. `node ~/src/skulkr/bin/skulkr.mjs scour rule` lists what arrived
  since; rule it the same way (ledger at `~/.local/state/skulkr/blits/scour/<area>/ledger.json`, code at
  HEAD), and send engine defects that change public behavior to Mike as questions.
- Agent runs (reviewers, fixers, the Codex delve) stay on this Mac; test runs (verifies, gates, a
  fixer's vitest) go to the fleet. `skulkr scour fix` without `--fleet` already splits it that way.

## Delve rulings, `transport.has`, and the testing split (2026-12-09)

Mike's asks, in order: "let's process the new skulkr delve questions" (twice); "all 11 of the
remaining questions need me to decide?" then "yes" to ruling five to their non-breaking defaults;
"throw for the first one. explain the second"; "add the read; call it has"; "ok" to `has` answering
for the current frame and branch; then "do we want to move src/testing.ts into the src/testing dir?
and ideally split those two files up a bit?" and "yes, write the handoff".

- Done: every defect the delve filed up to about 20:00 is ruled (`docs/audits/scour/rulings.jsonl`).
  Breaking options set aside are one Engine entry in `docs/TODO.md` ("Breaking alternatives set
  aside…"). Mike ruled a rest fade's `over` to throw (fade D37, types.voice D41; a fix run landed it).
- Done: `transport.has(mix)` (`src/engine/time/transport/joined.ts`): true only when the mix is a
  member and the transport stands at or after its join on the same tape branch. The preview-picks
  demos use it (`e5e35eca`); full suite and typecheck passed on the fleet.
- Not done: the `?panel` check of `/examples/blend-modes/`. Headless Chrome lost the demo's GPU
  context and the panel slider ignored scripted values. By hand: pick two modes, hold the clock,
  scrub back past the second pick; the large preview should switch back.
- Next: the delve is still filing (`node ~/src/skulkr/bin/skulkr.mjs scour rule --tenant blits`;
  empty at 2026-12-10 ~00:00). Rule as before: read-only agents verify against HEAD, engine changes
  that can break correct callers go to Mike.
- Then, agreed with Mike: move `src/testing.ts` to `src/testing/index.ts` and split it and
  `src/testing/deep.ts` into `setting.ts`, `check.ts` (checkPatch by stage), `state.ts`
  (checkClone, checkPack), `brands.ts`, `snapshot.ts`, `equal.ts` and `shared.ts`; update
  `package.json` exports, the `vitest.config.ts` alias and `site/tsconfig.json`. **Wait** until the
  queued `core.testing` and `core.deep` fix runs land and D71, D72 are ruled: skulkr names areas
  by path, so moving first orphans their fixes and ledgers.

## Guided fix rounds (2026-12-07)

**Landing by hand (Mike, 2026-12-07 ~21:05: "new plan: cancel all of the blits skulkr merge jobs and we'll merge
the branches in manually. no tests until everything is merged").** Done for runs 121, 124, 127–132 and 134: their
nine `--land` processes were stopped, `main` fast-forwarded to skulkr's already-built `batch/2026-12-08-scour129`
and merged the 124 and 127 batches, the full suite passed at `ef9790f9` (424 files, `onto test`), and `main` was
pushed ("push", ~21:20). Run 133 then landed through skulkr. Runs 135–149 have since landed through skulkr (recorded on `main`); The nine show "landed, unrecorded" in `scour guide ls`; which skulkr command
records them is unchecked. WebGPU tests (`npm run test:gpu` on teitou) passed at `6202ac04`, 562 of 562.
Why the skulkr landings stalled: a gated train failed `not fast-forwarded: the main checkout has uncommitted changes`;
skulkr-60 fixed that (skulkr `860c2ef`, `be5be98`, unpushed): a fast-forward now lands over unrelated dirty files.
Mike ruled out a per-tenant fleet gate slot (~21:10, skulkr `db74b17`).

Runs 3–31 have all landed on `main` (rounds t-1031 and t-1035 settled). Questions and leftovers are in
`docs/TODO.md` (Engine, Playground, Site and diagrams); rulings are in `docs/audits/scour/rulings.jsonl`. Nothing
is in flight. To pick a next round's areas: `node ~/src/skulkr/bin/skulkr.mjs scour ls --json`, summing
`fix.batches[].defects` per ledger and skipping a ledger with `running` set.

**Ruling design-sized defects (Mike's ask 2026-12-07: "rule on all of the new open skulkr questions").** Delves
running alongside keep adding them, so `node $S scour rule` is never empty for long; 22 waited at handoff. Method:
a background general-purpose agent per one to three areas gets "Read `scripts/scour-guided/ruling-brief.md` and
follow it exactly. Your area: <area>", returns a table; record each line with `scour rule <area> <ids> <ruling>
--why "<direction>"`. Bring `question` lines to Mike with AskUserQuestion (recommended option first), then record his
call as `fix` with "maintainer ruled (date): …". A `fix` ruling queues the area for a fix run by itself.

Maintainer `[maintainer]` questions in `docs/TODO.md` get the same treatment: agents draft picks with
`scripts/scour-guided/question-brief.md`, Mike answers via AskUserQuestion, the answer is ruled `fix` over the
old `filed` (the last ruling on a defect stands), and the entry leaves the TODO. Today's 2026-12-07 batch is done;
the grouped 2026-12-06 entry ("Scour questions on the playground and the engine, waiting on rulings") and the
older ones are not.

**Perf since v1.8.2 (Mike's ask 2026-12-07: "can we benchmark the current build vs. 2.0 and see if all of these
"fixes" have impacted perf?" — there is no 2.0; v1.8.2 is the last release).** `bench/runs/2026-12-07-v1.8.2-vs-7eac013f.txt`
(teitou, 5 rounds, FRAMES=1500; reduce with `node bench/lineage.mjs <file> [kB]`): runs not overlapping, `blend`
10k×3 +81% (kB/frame ×4.95), `back` 1k×3 +52%, `churn` +29%, `seek` 10k×3 +13%, `swap` +13%, `rest` +10%; most
other rows +3–8% with overlap. Bisected (`bench/runs/2026-12-07-bisect-since-v1.8.2.txt`): `blend` was `8dc48cb4` (scour D9), fixed in `a60bb950` (9.6 → 5.6 ms, 10.2 → 2.8 MB a frame). `bench/bisect.sh` takes `BISECT_ON=kB` for rows whose time is too noisy to split.

**Perf regressions before release (Mike, 2026-12-08: "let's keep going on the perf checks. the defect queue has
been mostly cleared and i want to release soon, but first i want to find and fix any perf regressions").** The number:
each row's ms a frame against v1.8.2, from `node bench/lineage.mjs <file>`. Landed on `main` (`e7406f97`). Findings and fixes:
`bench/README.md`, "Regressions since v1.8.2", one bullet a cause with its run in `bench/runs/2026-12-08-*`. Mike's
rulings (2026-12-08): a kit refuses channels named for inherited properties and a delta's inherited fields count, as at v1.8.2 (this reversed the morning's "fold reads stay exact"); `back`'s step times are lazy (done,
`5a8cb5df`). Each fix is a commit with its run and a README bullet. Where it stands: every row, alone on teitou
(`onto do --solo`), `bench/runs/2026-12-08-v1.8.2-vs-2be53e7e.txt`. Within 10% of v1.8.2 or faster: `fn`, `keys`
10k×3, `signal`, `glow*`, `named`, `spring*`, `tweens`, `churn`, `mixed`, `weasel`, `probed`, `kept`, `seek`, `back`,
`role`. Since then `c2d801c9` (`retiredWriters` asks the joining voices first): `swap` −7% in an A/B.
The rows left, solo again at `c2d801c9` (`bench/runs/2026-12-08-v1.8.2-vs-c2d801c9.txt`): `blend` ×1.22, `swap`
×1.16, `swapkeys` ×1.24, `rest` ×1.23, `keys` 1000×1 ×1.12, `tween` ×1.13, `churn` ×1.11. Kept the same, `rest` and
`swapkeys` read ×1.13 in the earlier solo run: two solo runs differ by ±10% too. Only `blend` has a known
cause (+230 kB: `blended`, past TurboFan's inlining limit since it began keeping a cell a subject, has its returned
share boxed; under the limit it still was not inlined: README "`blended` grew past"). The rest have no single cause:
a `swapkeys` bisect (`bench/bisect.sh`, 5 rounds) crept 1.09 → 1.23 ms over many commits and named a JSON-only commit.
Ms from a run sharing its node with another job are good to ±10% at best; judge by kB or a `--solo` run. Ruled out
and not to retry: reusing one `SelectorSetting` (V8 already removes it), a loop in place of `restore`'s `filter`, a
`Removal` class in place of `'removed' in voice` in `Steps.patch`; dropping `atRest`'s stamp get and set (`rest`
within noise, so the defect fixes that need them cost under ~3%); dropping `foldWith`'s `__proto__` check (`keys`
1000×1 and `tween` within noise). Looked at and not a lead: `Lane.positionOf` (4.9% of `swapkeys` with inlining
off, 0.5% at v1.8.2) is called the same 6.3M times at both and its class's fields are all declared; `churn`'s
extra kB are cue and qualify setup, not per frame; `tween`'s total allocation is 460 → 465 MB over 300 frames.
`bench/variants.sh` takes a cost apart
one perl substitution per build (`BASE_REV` for an older base); `bench/inlines.sh` prints TurboFan's inlining for named
functions. A helper that does a property read shares one lookup cache across its callers, which is what made the
first `ownField` slower than `Object.hasOwn`.

**Rows left (Mike, 2026-12-08 evening: "fix the smoke failure and start on the perf gaps", then "chase down
those remaining gaps", then "push, write a handoff, and then do some more perf checks").** The number: each
row's median ms a frame over v1.8.2, read with `node bench/lineage.mjs <file> kB` on a `--solo` teitou run of
`FRAMES=1500 bench/lineage.sh 5 v1.8.2 <rev> -- blend:10000:3 swap:10000:1 swapkeys:10000:1 rest:10000:2
keys:1000:1 tween:10000:1 churn:10000:1` (last: `runs/2026-12-08-v1.8.2-vs-9f441f39.txt`, before the fixes
below). Judge kB on teitou: `tween`'s and `churn`'s regressions show there and not on studio.
Later the same day (`0a02883d` → `5397c64e`, teitou, `runs/2026-12-08-perf-fixes-after.txt`): `tween`'s
171.8 → 15.0 kB a frame was `endRead` in `probe` (README, "`endRead` called at the end of every probe");
`rest` 1.278 → 1.128 ms from skipping `atRest`'s stamp lookup in an epoch with none (A/B'd alone,
`runs/2026-12-08-rest-stamped.txt`); `swapkeys` −9%; the rest within noise. `churn`'s ×1.9 kB shows
only on teitou. Still open against v1.8.2: `blend` ×1.17 (splitting `blended` ruled out), `rest`
×~1.2, `swap` ×1.10, `swapkeys` ×~1.05–1.15, `keys` 1000×1 ×1.2 in ms.
A later solo run on keiei (`runs/2026-12-08-v1.8.2-vs-7b765c63.txt`) read `blend` ×1.24, `swapkeys` ×1.15,
`swap` ×1.12, `rest`, `keys` 1000×1, `tween` and `churn` ×1.06–1.08, kB level but `blend`'s. Since then
`Steps` in parallel arrays (README) took `swap` −5%. Solo on teitou at `8e477397`
(`runs/2026-12-08-v1.8.2-vs-8e477397.txt`): `blend` ×1.19, `swapkeys` ×1.15, `rest` ×1.12, `swap` and
`churn` ×1.11, `tween` ×1.08, `keys` 1000×1 ×1.03; kB level but `blend` +230, `churn` +27, `tween` +4.6.
The `probe` inlining and `blend` boxed-share leads are dead (README, "`blended` grew past" and
"`probe` grew"). Doubling TurboFan's inlining budgets closes about half of each gap but `blend`'s
(README, "About half of what is left"): the rest is code size spread over the hot path, not one cause.

**Questions processed (Mike, 2026-12-08 evening: "actually let's process questions first", then on the
drafted picks "take the obvious ones. we'll go over the names").** Every scour defect waiting on a ruling and
every drafted `[maintainer]` question is decided: rulings in `docs/audits/scour/rulings.jsonl`, the rest
rewritten as `[agent]` entries in `docs/TODO.md` (`d8c18477`). `node ~/src/skulkr/bin/skulkr.mjs scour ls`
shows the areas now queued for fix runs. A second pass the same night ruled the 135 design-sized defects
waiting then (Mike took every lean, "take the leans"); `scour rule` was empty after it. Still open, in this order:
- **Names, with Mike** (a discussion, not a pick): the 2026-11-09 audit renames (`timestamp`, `Mix.played`,
  `Ticker.now()`/`hold()`, `blendMode`), the span field for its own budget's firmness (`core.types.voice`
  D4; `firm` floated), and the CPU function laying a color over an unrounded one
  (`site.src.live.examples.blend-modes` D7). TODO entries "Public renames…" and "Scour questions…, waiting
  on names".
- **Two `[maintainer]` questions never drafted:** "A staggered subject that finished its passes" and
  "Explainers sync their mixes on the kit's fixed frame steps". Draft with
  `scripts/scour-guided/question-brief.md`, then ask Mike.
- **Fireworks:** Mike listens once (limiter `95024087`), then the TODO entry closes.
Calls made without Mike: `core.fold.contribution` D28 fixed under `history` only (he said "you decide";
without history the clock changes kept would be unbounded). Guided fix 209 (`core.types.patch`, landed)
changed `Setting`'s default state type from `void` to `unknown` (`36d66bee`, in CHANGELOG); revert it and
annotate the 16 signals instead if he objects.

**Slimming the hot path: stopped (Mike, 2026-12-08, after the first candidate, outlining `atRest`'s fold
path, moved nothing: "stop and release").** The gaps above stand as the release's. What was tried is in
bench/README.md under "About half of what is left". Rules learned: `onto do` needs `--task`; `--max-cores 1`
kills `variants.sh` and `allocab.sh` (tar), use 2; `--ref <sha>` must name a commit holding every revision the
job names; never redirect a job's output into the tree it syncs.

**Stricter input instead of fuzzer fixes (Mike, 2026-12-08: "could we avoid a lot of the fuzzer finds by just being
more strict about what we accept as input as a matter of course?", then "do the channel-name rule first").** Asked
whether the ~3,300 defect fixes since v1.8.2 were worth it, a 50-entry sample of the unreleased CHANGELOG
(every 12th of 610 entries, judged from the text) read: 12 a user could hit, 28 rare but legal feature combinations,
8 degenerate input, 2 not fixes. Done: the channel-name rule, `a684590a` (Breaking entry in CHANGELOG; ruling above).
(1) the callback contract is built: `877c980e`, `972d0d88`, `7facbc3d` (docs/decisions.md, Behavior, 2026-12-08:
reads only inside a read, `target`, `stagger` and a motion's own `to`/`push`/`set` included; repairs after a throw
stay). (2) and (3) are built (my calls, Mike said "you decide"): `45a5822c`..`328ef480`, decisions.md "Numbers are
checked where they are given, not each frame"; creation refusals pinned in `test/input-contract.test.ts`; seeded
sweeps in `test/hardening/` (`npm run test:hardening`, out of the gate); scour's `rules` point at both entries
(+~58 tokens a job). Kept, since without them garbage outlives the input: the follower NaN snap, `grid.ts`'s
`finite()`, the probe rows' NaN sentinel guard. Full suite and hardening passed on the fleet. `churn` read 4% slower
after `7facbc3d`, rounds overlapping. Landed on `main` and pushed (`e7406f97`, 2026-12-08).

Checking a guide in the headless browser: the panel's scrub slider is a React input, so set it through
`HTMLInputElement.prototype`'s `value` setter before dispatching `input`; a plain `value =` is ignored.

How a round runs here: `scripts/scour-guided/open.sh <area> <scratch dir>` opens a run and writes `brief-N.md`; a
background general-purpose agent gets only "Read your brief at <path> and do exactly what it says." Three at once.
On its report: `scour rule` its not-a-defect, duplicate and already-fixed ids; file questions as `[maintainer]`
entries in `docs/TODO.md` Engine (commit that file alone) and rule them `filed`; then `nohup node $S scour guide
<area> --land > <scratch>/landN.log 2>&1 &` and open the next area. On a verify failure, SendMessage the fixer
the failing tests (its worktree is usually gone: tell it to re-add it on the same branch and `npm ci`), then
`scour guide <area>` and `--land` again. Some areas need the ledger id with its hash suffix
(`ls ~/.local/state/skulkr/blits/scour/ | grep <area>`). Each landing's gate runs the full suite on the fleet, so a
round needs no `onto test` of its own when `main` fast-forwards onto the last gated tip.

## Moving the timeline libraries onto `/show` (2026-12-09)

Mike, 2026-12-09 morning: "let's move the timeline libraries. what is /show?"; then on blinken,
offered compiling through blits internally (A) or making `EffectSpec` a blits show (B): "sounds like
B is cleaner? if so, B".

- **Done:** x-pcb (`198b897` there), beamos (`91c6440`, also 0.8.1 → blits 1.9.1), blinken
  (`45e5152`). Each was compared frame by frame against the old player before the old one was
  removed; what differed is in its commit and in `docs/show.md`.
- **My call on B:** blinken's authoring shape (`EffectSpec`, pieces `{ move | mod }`) stays. Staging
  compiles it to arc cues whose pieces are real kinds (`move:<name>`, `mod:<name>`) built from data.
  Renaming pieces to `kind:` would touch ~46 files and saved links for no change in what plays. Raise
  it with Mike if he meant the public schema too.
- **blinken now sends `../blits` to the fleet** (`.onto/tests` `with:`). Before that, nodes tested it
  against a November blits copy, which hid four shader tests that fail against blits `main` (filed
  in blinken's `TODO.md`, "Shader tests fail against blits `main`"). blinken pins blits-panel 1.9.0
  and locks blits at 1.9.0, because panel 1.9.0 refuses blits 1.9.1 (the lockstep gap in State).
- **Next: klieg**, the last one. `docs/show.md` "klieg": it first has to move its slot crossfade
  (`weightAt`, `motion/compositor.ts`) onto `mix.arc`, then `fire()`'s timeline becomes an arc cue.
  Same method: keep the old path, compare reads before deleting it, and commit in klieg.

## Working down the TODO's [agent] list (2026-12-03)

Mike, 2026-12-03, after a list of the open `[agent]` entries in `docs/TODO.md` (the panel-hold bug, a
vec with a quat member, moving the five timeline libraries onto `@msb235/blits/show`, then the Speed
section): "work your way down the list".

- **Done:** the panel hold at rate 0 sleeps (`f74071ff`); a vec with a wide member folds in place on
  a lane (`d7551415`). The vec entry stays open for springs at 3.2× plain; its TODO entry has the
  numbers and the lead left (each part copied through scratch in `memberspace.ts`). Per the
  bound-the-tuning rule, no more A/B rounds on it without a new lead.
- **In progress: the move onto `/show`.** x-xstitch is done (`6a43955` there, no remote, on blits
  1.8.2 pinned exact). Next is x-pcb, then beamos, blinken and klieg. For each, write the old player
  next to the new one in a scratch test and compare reads at every 50 ms before deleting it; x-xstitch
  matched to 2e-16.
- **x-pcb calls already made:** its envelope becomes the cue's `fade` (smoothstep is exactly
  `{ bezier: [1/3, 0, 2/3, 1] }`), and `draw` reads `cue.fade` from its kind's second argument. Its
  `last()` channels (`pulse`, `count`, `flip`) are safe under a fade because the default band passes
  any weight above 0. A left-out `in` is written out as the whole length. The lab's `ShowPanel.tsx`
  edits layers, and `apps/lab/src/hash.ts` writes the show into public links, so read old `layers`
  links by converting them to cues (my call: the site is on Pages and old links are out there).
  x-pcb's own `TODO.md` has a "Move onto blits' show schema" section to retire when it lands.
- **Not started:** the Speed section of `docs/TODO.md`.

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
