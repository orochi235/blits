# bench

How blits' frame cost is measured, for whoever changes a hot path next: the tools, the rules every
run follows, the traps that have produced wrong numbers, and the ideas already tried and backed
out, so they are not tried again. Benches run on a fleet node (`onto do --kind bench`), never on
the machine being used.

## Comparing two builds

- `AB_EACH=1 bench/ab.sh <rev-a> <rev-b> <rounds> [rows...]` builds each revision from
  `git archive` and alternates which runs first each round. A revision of `.` is the synced
  working tree; the other has to be a commit `origin` has. `AB_EACH=1` runs each row in a process
  of its own. `bench/abdirty.sh` compares an uncommitted diff with no commit on origin.
- `AB_BENCH=bench/frame.mjs` makes both sides run this tree's bench, so both print `kB/frame`.
  Without it each side runs its own bench, so a row or setting added since the older build (such
  as `LONG`) is silently ignored on that side and the A/B compares unlike runs.
- `bench/frame.mjs` takes `form:n:v` for a row its list does not hold, such as `fns-:10000:1`, and
  `OUT=blank` to probe into a pose of the mix's own (`mix.pose()`) rather than a host's `{}`.
  `RETARGETS=1` gives the mix `retargets: true`, so each probe keeps its pose in `Probes`.
  `LONG=<ms>` sets the long tween rows' length (10 s): `LONG=1e9` keeps `tweens^` and `weasel^` in
  flight through `FRAMES=5000`, `LONG=1` lands `tweens^` on its first frame.
- `node bench/medians.mjs <output>` reduces a run to medians; `node bench/allocs.mjs <row>` lists
  the functions that allocate.
- `bench/start.mjs` times cueing N one-subject voices and the first two frames; `LINEAGE_BENCH=start.mjs
  bench/lineage.sh` compares builds on it, and `medians.mjs` reads it as `<form>-first` rows.
  `PROF=<dir>` profiles the first frame alone, read with `bench/profsum.mjs` (`INCL=1` for
  inclusive time, `UNDER=<function>` for only the samples under it, such as `UNDER=pull`),
  `bench/proftree.mjs` and `bench/lines.mjs`; `ALLOC=1` samples what it allocates.
- `bench/requalify.mjs` times the frame a voice off lanes ends among a crowd, the frames it does
  not (`-rest`), and `requalify` itself; `unnamed` and `within` cue the voice over every subject,
  unbounded or around a ball, and `atrest-quiet` and `atrest-named` time `atRest` over the crowd
  (`-ask`). `EVERY=1 MS=1e9` keeps one voice playing from the first frame. `bench/reorder.mjs` times `pull` over a list in another order than its numbers,
  `splice` and swap-remove churn among them. Both run under `LINEAGE_BENCH`, and `medians.mjs`
  reads them.
- `bench/sparse.mjs <kind> <N> <rounds> <share>...` times `pull` over a share of N one-subject
  voices with their crowd forced to fill, forced idle, and left to its line, to place a crowd's
  `SPARSE.crowd` line; `MODES=line` runs the line alone under `AB_BENCH`. Crossovers measured
  2026-11-21 (`runs/2026-11-21-sparse-crossover*/`): tweens 13% at 10k and 17% at 1k, so a
  crowd's tween line reads between the two on the log of its size; springs 6–7%, keys 4–5% and
  fns 11–12% at either size.
- `bench/cue-wide.mjs` times one cue of a voice naming 1M subjects with a stagger on the stock mixer
  in node, the mixer row of `bench/gpu-cue.mjs` on any node; `CUES=k` cues k on one mix, as
  gpu-reach's `MIX=owned` does, and `FIRST=1` times the frame after. `bench/cuewide.sh` builds
  sides in a `--kind build` job and runs them interleaved; `bench/places.mjs` times building a
  lookup of 1M subjects each way `Named` could, and `bench/weakcost.mjs` holding 1M weakly each
  way `Numbers` and `Store` do.
- `bench/ended.mjs` times a frame in which N single-subject tweens end and are dropped, and `bench/wide-motion.mjs` one
  tween meeting, leaving, and being dropped on 200,000 subjects, each under `AB_BENCH`.
  Filing the motions a drop has to ask by subject (2027-01-01, studio, `runs/2027-01-01-drop-strays-*.txt`) took 5,000
  ending at once from 1,062 to 15 ms, `churn^` to 0.89×, and the wide tween nowhere past noise.
  Asking a patch several mixes have played at every drop left it at 1,034 to 17.5 ms against the `main` it landed on (same day and node).
- `bench/waiting.mjs [shape]...` times a frame while 200 anchored voices wait, each asking its anchor again, under `AB_BENCH`.
  Keeping whose mark each anchor answered with, for `mix.waits`, costs about 4% with history and is within noise without it
  (2026-12-31, four rounds, `runs/2026-12-31-waits-ab.txt`).
- `bench/placement.mjs <N> <repeats> <shape>...` times cueing N voices in the shapes that reach the placement cycle
  check, under `LINEAGE_BENCH`. Walking every loop for every cue took 88 ms for 100 cues into a queue beside one
  follower, against 3.1.1's 3.9 (2026-12-29, `runs/2026-12-29-placement-before.txt`). Skipping the walk where nothing
  leads back to the cue takes 4.5 against 3.2, and a chain of anchored starts 11.2 against 17.9
  (`runs/2026-12-29-placement-shortcut.txt`).
  Its `free` row had gone to 2.3× of 3.1.1 warm: `VoiceSetting` defined four own accessors where it had two, at about 0.2 µs
  each, and `readSpec` looked up 33 fields by name on every spec. Making `keep` and `lag` plain fields, the setting on its first
  read, and the search only for a spec a spread would not copy whole reads 0.74× of 3.1.1 warm and 0.84× cold, with six
  `frame.mjs` rows at a geometric mean of 1.000 (2026-12-31, `runs/2026-12-31-cue-setting*.txt`). Making the setting late alone
  only moves its cost to the first frame, so read `start.mjs`'s `cue` and `first frame` as one sum.
- `bench/owned.mjs [form...]` times stepped voices under two owners, where a frame looks up when a
  clock reached a start or an end (`meet`, `ends`, `turns`, `written`, and `still` for comparison). Run it with
  `AB_BENCH=bench/owned.mjs bench/ab.sh`. Moving every inverse of a clock into `time/map.ts` (2026-12-17,
  nine rounds, `runs/2026-12-17-time-map-*.txt`) read 0.99–1.00× on its rows, with `ends` allocating
  1,077 → 428 kB a frame and `turns` 729 → 465. Seven `frame.mjs` rows read 1.00–1.03×, geometric mean
  1.015: no row is significant, but six of seven lean slow, so compare against `7e9c9dbee` before
  blaming a later step for it.
  Keeping one list of the clocks a voice was given (2026-12-18, nine rounds against `7fd6a2f26`,
  `runs/2026-12-18-clock-list-*.txt`) read 0.95–0.98× on its rows, geometric mean 0.972, with `ends`
  allocating 450 → 359 kB a frame and `turns` 470 → 333. Eight `frame.mjs` rows read 0.91–1.04×,
  geometric mean 0.993. `ends`, `fn`, and `rated` are significantly faster, and no row is significantly slower.
- One place to let go of a voice, options read once, and the compared GPU math (2026-12-18, `b40eea614` against
  `3ce64667f`, `runs/2026-12-18-scour-landing-*.txt`): over 15 rounds on studio, `fns` frames read 1.025×, which is
  significant, and no other row is slower: `swapkeys`, and `start.mjs` on `named` and `springs`, read 0.87–1.03×. Seven
  rounds on keiei before that read 24 rows at a geometric mean of 1.036, with `fns` at 1.23× and the second frame of
  `named` at 1.26×. Nobody has repeated or explained `fns` there, so compare a later `fns` slowdown against `3ce64667f`.
- `bench/nest.mjs [form...]` times the motions that borrow buffers for a call: tweens and springs on `ink`, `affine`
  and `quat`, a spring retargeted every frame (`lands`), and a value and velocity read back (`reads`). Run it with
  `AB_BENCH=bench/nest.mjs bench/ab.sh`. Lending every buffer through `src/nest.ts` (2026-12-18, nine rounds against
  `d870ecbef`, `runs/2026-12-18-nest.txt`) read 0.99–1.02×, geometric mean 1.003, no row significant. Reading through
  `Ambient.within` cost a closure, 128 B a read, so `Motions.read` uses `enter`.
- The `spans` row of `bench/frame.mjs` read 14.6 ms a frame and now reads 0.35 (2026-12-31, studio, five rounds against
  `b412954b6`, `runs/2026-12-31-spans-owner-weights-ab.txt`), the other rows at 0.91–1.02×, none significant. Nine tenths of it was
  `laneOwnerWeights` asking every voice under every owner about each subject read, from `52363751d` on; it now goes up from the voices
  lanes hold for the subject. `pairs`, whose voices name two subjects each, went from 6.2 to 0.56, and `pairsfree`, with one of them
  owned, reads 1.02× (`runs/2026-12-31-spans-pairs-ab.txt`). A first cut asked every such lane about every subject, which `spans` can't
  show: time `pairsfree` after touching it.
- `bench/inputs.mjs` times weights that read input signals, with and without `history.inputs` (`+rec`). Run it with
  `AB_BENCH=bench/inputs.mjs bench/ab.sh`. Recording the inputs under a weight apart (2026-12-27, four rounds against
  `866227c75`, `runs/2026-12-27-weight-inputs-ab.txt`) read 1.61× on `ball+rec`, a recorded level times a ball, the one row
  whose reads are split. Lending the taps and sharing history entries among subjects took only 8% off; a profile put the cost in
  trimming each subject's list, which copied out what it dropped with no store to page to, and in tapping each level for each
  subject. With both gone (2026-12-28, five rounds against `ea8ecdf6b`, `runs/2026-12-28-weight-inputs-ab.txt`), `ball+rec` reads
  1.06×, `level+rec` 0.88×, and the rest 0.97–1.03×.
- `bench/rest.mjs` measures a mix at rest under `onto do --solo --gui`: a gpu host that syncs and
  asks for a channel every frame, and a ticker under level weights, each as it is and
  with the resting checks edited out (the `old` rows).
- `bench/restart.mjs` times a stop (a fade and a `drop`) among N one-subject tweens read by `pull`,
  in weasel's shape; `LINEAGE_BENCH=restart.mjs bench/lineage.sh` compares builds on it.
  `bench/stopparts.mjs` times a stop's parts and `bench/stopprof.sh` profiles it.
  `bench/stopmaps.mjs` counts the Maps, WeakMaps and Sets a stop and a steady frame touch, by caller,
  and `bench/stopextra.mjs` times a stop with extra subject-keyed maps of its own (`EXTRA=k`), the
  most that folding one of the mix's away could save.
- `bench/grid.sh <rounds> [rows...]` runs `frame.mjs` rows with no grid and on a 12-a-second
  `grid` (`GRID=<ms>` in `frame.mjs`), interleaved; at 60 Hz four frames in five hold their
  sampled time and skip moving the mix. On keiei, 2026-12-11, five rounds
  (`runs/2026-12-11-grid-alloc.txt`), medians: `keys` 10,000×3 1.44 → 1.10 ms a frame (0.76×) and
  183 → 158 kB, `tweens^` 10,000 0.34 → 0.23 (0.66×), while the off-lane rows `keys-` (0.95×) and
  `fns-` (1.04×) fold every probe again. That run follows a fix: `Mixer.sampled` kept its cache in a
  double field, which boxed a heap number on every probe, and `keys` on the grid had read 364 kB a
  frame (`runs/2026-12-11-grid-hold.txt`). The branch with no grid against main (`runs/2026-12-11-grid-vs-main.txt`)
  read 0.85–1.04× a row, geometric mean 0.96. `bench/ticker-wakes.mjs [seconds]` counts a ticker's
  animation frames, syncs and `after` calls over one looping voice on a simulated 60 Hz display: in
  10 s, 601 each with no grid, 241 frames and 121 syncs at 12/s, 121 and 61 at 6/s.
- `bench/score.mjs [scene...]` times the playground's score in node: compiling a composition and
  drawing its clips (`-open`), drawing them again from that build (`-redraw`), and a right-edge drag
  and a move (`-passes`, `-move`), from 6 voices over 72 subjects to 64 over 4,096.
  `LINEAGE_BENCH=score.mjs bench/lineage.sh` compares builds, and `medians.mjs` reads it.
- `bench/wakes.sh <rounds> <out.jsonl>` times `marks(last, now)` a frame over 10,000 silent timer
  voices with nothing due (`idle`), and with one re-armed by a `seek` each frame (`rearm`), on the
  tree without its uncommitted `src` diff and with it; send it with `--ref $(git rev-parse HEAD)`.
  `bench/wakes.mjs` writes one JSON line per process, every frame's time in it. On keiei,
  2026-11-30, five rounds each (`runs/2026-11-30-wakes/keiei.jsonl`): the visit to every voice
  took 1.20–1.35 ms a frame idle and the same re-arming; the mark index takes 0.0004 ms idle and
  0.0012–0.0014 ms re-arming, and its first ask, which builds it, 18–37 ms against the visit's
  11–16. `teitou-sorted-fresh.jsonl` is an earlier build that sorted its new entries each ask:
  0.03 ms re-arming.
- `bench/springreads.sh <rounds>` times weasel's animator shape, `springs^` with each voice's
  handle `read` every frame (`READS=read` in `frame.mjs`) or its `landed` asked (`READS=landed`),
  and `bench/springreads.mjs` tables it. At 10,000 springs on teitou a `read` a voice cost 3.59 ms
  a frame over 0.46 without, and 2.20 once a read skipped building its stretch and looking its
  voice up (2026-11-26, `runs/2026-11-26-spring-reads*.txt`).
- `bench/axis-vec.mjs [--rounds N] [--frames N] [--out runs.jsonl]` times `pull` over a 9-axis
  vec of sums, of sums with one angle axis, of angles, of sums with two `mul` axes, and of the angle
  mix with lanes off, under a looping `keys` voice and a spring per subject. At 10,000 subjects on
  teitou one angle axis among sums cost 0.97× all sums under keys and 1.08× under springs, against
  13.6× and 3.2× with lanes off (2026-12-01, `runs/2026-12-01-axis-vec.{jsonl,txt}`). Modes
  `quat` and `quatoff` make four of the nine axes one `quat` member, lanes on and off; `--modes`
  picks modes and `--label` (or `LINEAGE_REV`) tags each line. Run through `bench/lineage.sh`
  against the build before wide members (04f65939), every plain mode stayed within noise on
  msb-uai (0.97–1.04×) but springs over sums with one angle axis at 10,000, 1.15×; a rerun of that
  row on teitou, six runs a build, read 0.763 before and 0.762 after. The quat member costs:
  1.82 ms a frame at 10,000 under keys (0.26 all sums) and 6.58 under springs (1.02), 4.14 and
  5.81 with lanes off (2026-12-02, `runs/2026-12-02-vec-members/` and `-bisect/`).
- `bench/lineage.sh <rounds> <rev>... -- <rows>` runs this tree's bench over any number of builds,
  releases included, and `bench/lineage.mjs` tables it.

## Rules every run follows

- **Raw output first.** Each run's output goes in `bench/runs/<date>-<what>.txt`, headed by a `#`
  line naming the node and the command, before it is reduced (2026-10-20).
- **Every change measured goes in `ledger.tsv`, kept or backed out.**
  `LEDGER="<what it does>" LEDGER_NODE=<node> LEDGER_FRAMES=<frames> node bench/medians.mjs <output>`
  appends its rows; `LEDGER_REV` names the commit a `.` stood for, and a change backed out is
  written `(backed out) ...`. `node bench/ledger.mjs [row]` lists each row's entries with the
  product of the kept ones' ratios (2026-10-20).
- **Judge a small gap by kB, or by ms from a `--solo` run.** Ms from a run sharing its node is good to
  ±10% at best, and one row can move ±5 to 10% between two solo runs, so settle a suspect row with an
  interleaved `bench/ab.sh` (2026-12-10).
- **Give `bench/variants.sh` and `bench/allocab.sh` at least `--max-cores 2`**: at 1, `tar` alone stops
  the job (2026-12-08).
- **A helper that reads a property shares one lookup cache across its callers**, so moving a check
  into one can cost more than the check (2026-12-08).
- **Time a history row (`kept`, `seek`, `sendkept`, `sendseek`, `back`) at `FRAMES=1500`.** At the default 300 its 5 s
  window fills only as the run ends, so nothing it lets go of is measured.
- **Allocation is a median over rounds on a fleet node, never one local run.** A row whose patch
  returns an object reads one of two `kB/frame` values run to run on one build: `fn` 10k×3 read
  2,442 or 4,318 on one Mac (2026-10-11).

## Traps

- **A node's `node_modules` can be stale.** One had a `@weasel-js/history` without `timestampAt`,
  so `kept` and `seek` failed (2026-10-11). Start a bench job with `npm ci`.
- **Leave `seek` out of a run over releases before 0.11.0**, or give it its own: v0.7.1 takes
  1.2 s a frame on it, and the first run over releases hit its 90-minute limit in round 2
  (`runs/2026-10-20-releases.txt`; the rerun without it is `runs/2026-10-20-releases-no-seek.txt`).
- **A 10,000-subject `kept` run on a laptop lands near 5.5 or near 7.5 ms**, by how far V8 grows
  its young generation (`--max-semi-space-size` 4 against 32 gives either). Read it over many rounds.
- **`fns` reads in modes by build**, so time a lanes change on such a row with a switch inside one
  build, not with `ab.sh`.
- **The `kept` rows never run on lanes**: their two plain voices write `dark`, which the stateful
  voice writes too, and a channel any unfitting voice writes is closed. They measure the general
  path alone.
- **The `keys` row probes into a host's `{}`**, so it allocates about 180 kB a frame at 10,000
  subjects where `OUT=blank` allocates 19 to 32 kB (teitou, 3 rounds,
  `runs/2026-11-04-keys-out-blank.txt`): a number stored into a literal's shape is boxed. That is a
  host's cost, which `mix.pose()` removes, not the mix's.
- **On a node, `HEAD` is the node's base commit, not the one synced**, so `same.sh` and `ab.sh`
  refuse it in a dirty tree (2026-10-26).
- **Confirm a short-run regression at `FRAMES=5000`** before chasing it: 330 frames can end before
  the JIT settles. The glow rows read mostly warm-up at the default.
- **`turnover^` and `named` read two ways on identical code**, by process (0.43–0.46 or 0.48–0.54
  ms; 1.23–1.26 or 1.41–1.51 ms). Six runs a side at least.
- **Rows run earlier in one process change a later row's numbers** (the heap a 100k row grew):
  `AB_EACH=1 bench/ab.sh` runs each row in its own process.
- **`glowo`, `glowokeys` and `hues` cue `ink()` from 2026-11-21**, not the deprecated
  `color({ lerp: 'oklch' })`, so their ledger rows before then measured another channel, and a build
  before v0.16.0, which has no `ink`, cannot run them. On one build `ink()` read `hues` 17% and
  `hues^` 46% slower than the old channel, before ink folded as a sum
  (`runs/2026-11-21-ink-fold-sum.txt`).
- **A short `bench/frame.mjs` process runs on about 1.5 cores** (V8's compiler and collector
  threads), so `onto do --max-cores 1` stops a job of default 300-frame runs. Run rows at
  `FRAMES=5000`, and build in a `--kind build` job of its own (2026-11-21).
- **A CPU profile's first sample carries the profiler's start-up**, 16–37 ms of self time in
  whatever frame called it (`console.profile` in Chromium, inspector `post` in node). Over a call
  of 30–80 ms that reads as a third of it in the caller: the "rest of `cue`, inlined" in
  `runs/2026-11-21-gpu-cue.txt` was that one sample (`runs/2026-11-21-cue-wide-prof-base/`).
  Drop sample 0 or read `positionTicks` before splitting a short call.
- **The heatmap stress demo plays a lanes twin**, so profile `bench/heatmap.mjs` with
  `bench/heatprof.sh` (`INLINE=off`, `LINES`, `CALLERS`), not `bench/stressprof.sh heatmap`.

## Where `seek` stands

A seek back 300 ms and a return before every sync cost about 1.9 ms a frame at 10,000 subjects
(msb-uai, 2026-10-20, 9 rounds, `AB_EACH=1 bench/ab.sh a0a5bf4 c101d90 9`, ms a frame):

| Subjects | `kept` | `seek` | Seek back and return |
|---:|---:|---:|---:|
|  1,000 | 0.627 | 0.861 | 0.234 |
| 10,000 | 7.224 | 9.089 | 1.865 |

One build's `seek` runs spread 8.67 to 10.07 ms there, so a change worth under about 5% does not
show in 9 rounds. A profile names the put back of a record stepped on from the copy it would be
put back from as the lever (9% in `keptOf`, the first read of that copy). An inexact build skipping
every read of the copy read 8.400 against 8.766 ms in 5 rounds, runs overlapping, so an exact skip
saves at most about 4%; the cost looks like a cache miss that a skip would move to the next read
rather than remove (inferred, not measured). An exact skip needs every field `copyHeldInto` copies
shown equal on the record, or those fields cached on its `Ahead`, which grows it by about what the
read saves. A narrower inexact skip made 403 of 2,000 `SAME_SEEK=1` scenes differ and failed 7
tests. Not built.

## astv's motion bench against 0.7.1

`bench/astv-motion.sh` runs cases of astv's `motion.bench.ts` on any blits builds, published or
commits, turn about, and `bench/astv-motion.mjs` tables them. Measured on teitou, 10 rounds, astv at
`eeee2a36` (2026-11-21, `runs/2026-11-21-astv-remeasure/`), mean µs a frame, median of rounds:

| Case | 0.7.1 | 0.8.0 | 0.8.1 | 1.2.0 | 1.4.0 | `b2e157dc` |
|---|---:|---:|---:|---:|---:|---:|
| Glides, 20 documents | 10.48 | 14.95 | 10.91 | 10.38 | 10.04 | 10.81 |
| Progress clocks | 1.29 | 2.31 | 1.62 | 1.66 | 1.65 | 1.71 |

Glides sit level with 0.7.1; its runs spread 7.4 to 12.0 on one build. Progress clocks cost about
0.4 µs a frame more, every run of 0.7.1 at or under 1.33 and every later one at or over 1.51.
Profiles of that case (`runs/2026-11-21-astv-clocks-prof/`, 3 runs a build of 200,000 frames)
put the gap in many small per-sync costs from features added since, none over a fifth of it:
`DueQueue.takeEvery`'s three `length` writes, `Filed.off` unfiling each retired clock's voice,
`tick` pushing a history frame, `Departed.add`'s marks, `shownAt`, `shed`, and a probe's fold
split into `contribution`, with GC up a third (measured). No one change brings it back (inferred).

## Tried and backed out

Each moved no number outside run-to-run spread, or cost more than it saved. The ledger holds the
rows where one was timed.

| Change | Result |
|---|---|
| A store site per lane position for a scalar channel, a site per scalar channel in `copy`, folding a delta's number in `foldDelta` (2026-10-11) | no change to the `keys` row's allocation |
| Growing a lane's arrays to the subjects probed last frame; handing `LaneHost.ready` its numbers through `Lanes.arg` | no change |
| Filling a band-switching lane's bands only on the frame its weight reaches 0, not every frame at 0 (msb-uai, 2026-10-10, 7 rounds against `350991c`) | `glowl` 2.359 to 2.393 ms, runs overlapping |
| Writing a spare copy's state into its own object in place (`7768e08`, reverted in `d1ef4fe`) | `seek` 9.52 against 9.32 ms; two walks over the keys cost more than the allocation saved |
| Putting records back through one class's methods instead of two closures per voice (`c101d90`, reverted in `b6e8f88`) | `seek` 8.852 against 9.089 ms, rank test short of chance |
| Storing a channel's primitive rest without `copy` (`f1523e0`, 2026-10-20) | no row moved |
| Storing a rest into the pose by name, the ceiling for a function made per kit (keiei, 2026-10-20) | the ledger's "ceiling" rows |
| Answering a probe with nothing laned at the top of `Lanes.prepare`; taking `own`'s targeted voices off lanes as a crowd (2026-10-21) | no change |
| Leaving `GENERAL_PROBE` unstamped in `linked` (2026-10-21) | about 9% faster, but a voice coming back onto a lane could report a stale `weightOf` |
| Storing stretches as Float64Arrays (`b4a4260`, 2026-10-02); reading a crowd's keys stops as flat numbers (2026-10-03) | no change |
| On `swap`: linking a voice stepped twice once; handing `foldNow` its met lanes; skipping the chain walk for a never-linked voice; presizing a lane's `records`/`deltas` (2026-10-26) | no change (`bench/runs/2026-10-26-{dedupe-steps,met-lanes,unchained-walk,presize-records}.txt`) |
| On roles: clearing `taken` once before inline members; priming a signalled setting once a lane call; clearing once before a member-at-a-time gather (2026-10-26) | short of significance (`bench/runs/2026-10-26-role-*.txt`, `-locus-*.txt`) |
| Carving motion buffers from a shared slab; keeping a named subject's record out of the WeakMap (2026-10-25) | no change to starting tweens |
| Finding a voice's crowd without mapping its channels, building `regroup`'s keep set and seat copy only over existing crowds, walking `qualify`'s lists by index (2026-11-12) | `tweens-first` 28.7 against 28.3 ms, U 26.5 at 8 rounds (`runs/2026-11-12-crowd-join-start-ab.txt`) |
| Writing a motion subject's first stretch straight into its run, with no stretch object, and a still velocity's zeros pushed rather than `new Array(n).fill(0)` (`6ab68648`, 2026-11-21) | `tweens-first` 31.8 against 31.7 ms, U 28.5 at 8 rounds, 34.6 MB allocated against 34.3 (`runs/2026-11-21-row-alloc-fresh-direct-ab.txt`) |
| One `Seat` per crowd voice (`eed156c`); skipping the due-queue push of a voice retiring at once (2026-10-29) | no change to a stop |
| Pooling everything per voice (2026-10-05); cutting churned-voice garbage from 21.5 to 11.7 KB (2026-10-24) | no row moved; weasel's lever is blits' per-frame work, not bytes per voice |
| A motion patch's `runs` as a plain array | `tweens^` 6% slower; copying into a Float64Array first made `weasel^` 15% slower |
| Dropping a later frame's undrained events on a seek back without reading each, and into a fresh array (2026-12-16, `runs/2026-12-16-sendseek-variants.txt`) | `sendseek` flat against `ed1ddb0b0`; what `1eedef39d`, which drops them, still costs is 1% on teitou and 3% on msb-uai |
| The keys search inside `fold` | `fold` stopped inlining and boxed each row's phase (+155 kB a frame) |
| Skipping `pullRun`'s `FILLED`/`IDLE`/`SEEN` checks behind a write counter (2026-11-03, reverted in `4a80fd1`) | `tweens^` −3%, but `turnover^` and `churn^` +4–5% |
| Counting `pullRun`'s probes in locals; answering `runMotion`'s same-`since` check before `same`; inlining `linked` into `probe`/`atRest`; moving `popDue`'s loop out; skipping `atRest`'s second `chains.get` | no change |
| A public `keys` read into a reused out object (2026-10-08) | slower than `at` (0.87 against 0.78 ms); V8 removes `at`'s fresh object |
| Writing `pullRun`'s `LANE_PROBE`/`LANE_FILL` once per run | not tried, and not to try: every pace loop reads them by slot, so it would make a second place for the answer |
| Writing the trail's subject list only where a subject moved (2026-11-11) | `tweens^` +4% (`bench/runs/2026-11-11-trail-list-ab.txt`) |
| Skipping `DueQueue.takeEvery`'s `length` writes when they change nothing, the largest single share of astv's progress-clock gap (2026-11-21) | progress clocks 1.805 against 1.758 µs (U 45), glides 11.12 against 11.86 µs (U 19, slower), busy stage level (teitou, 10 rounds, `runs/2026-11-21-astv-every-length-ab/`) |
| Three variants of `levelsOf`'s delay hash (2026-11-11) | none faster than about 2 ns a subject |
| Copying each fn result into a delta the record owns, to end the finder commit's pretenuring (2026-10-29) | GC pauses fell, `glowb^` 14% slower; the pauses are 8 µs of a 100 µs loss |
| Building records with a class (`new`) | layout and time unchanged |
| Laying records out contiguously, the last lead for the finder commit's 8–15% (2026-11-21) | slower, not faster: on main, `--single-threaded-gc` puts 1997 of 1999 bounded-lane records one record apart against 1259, and `glowb^`, `glowbn^`, `glowbp^` read 6–10% slower (U 14, 5, 8; its GC costs 4–6 µs of that), so layout is not the cost (msb-uai, 7 rounds, `runs/2026-11-21-finder-layout-ab.txt`, `-recaddr-gcthreads.txt`). The October layout gap did not recur either: the flicker lane sat 1966 and 1982 of 1999 contiguous at `c93ca73` and `4350a86` (`-finder-recaddr.txt`, `bench/recgaps.mjs`), yet `4350a86` still read 10–13% slower in the same job (`-finder-ab-again.txt`) |
| A segment lookup shared by keys tracks whose stops sit at the same phases: a 256-slot memo, phase to segment, on a timing interned across patches (2026-11-11) | 98% of the stress rig's searches hit it, yet `read` p50 0.955 against 0.953 ms without (teitou, 7 rounds, `runs/2026-11-11-timing-memo-ab/`): a 9-stop binary search costs what the lookup does |
| Folding the lane signal read: `call` skipping its second `primeLaned` after `host.signal`, which calls the signal without `base` (2026-11-12) | heatmap lanes `pull` 5.216 against 5.248 ms (studio, 7 rounds, `runs/2026-11-12-heatmap-signal-fold-ab.txt`); `one`'s self time moved to the next line, so it is not call overhead |
| Running a role inline past members yet to start, done or idle, not only when every member plays (2026-11-21) | `rolewait` 3.797 against 3.679 ms, U 20 at 9 rounds on a shared node; gathering then folding costs about what inline does there (`runs/2026-11-21-role-inline-waiting.{txt,diff}`, the diff also holding the ink change) |
| `Trail.record` comparing its list with the one it holds before storing each subject (2026-11-21) | `tweens^` 0.283 against 0.282 ms, `weasel^` 0.307 against 0.299 (msb-uai, 8 rounds, `runs/2026-11-21-steady-tweens-switches.txt`) |
| A cheaper read for a subject owing a laned voice to the general path: an upper bound that queued its lane values with no pose and read the owed voice without folding it, so not correct (2026-11-21) | heatmap `spring/const/ink/on` 2.707 against 2.952 ms (msb-uai, 5 rounds, `runs/2026-11-21-heatmap-owed-bounds.{txt,diff}`); not built, since a pull's fill committing the retarget leaves nothing owed there (2.153 in the same job) |
| `drop` looking a subject's chain up once rather than three times (2026-11-21, `runs/2026-11-21-stop-one-lookup.diff`) | a stop at 40,000 subjects 2.505 against 2.615 µs, U 31.5 at 10 rounds, and 1.510 against 1.440 at 10,000 (msb-uai, `runs/2026-11-21-stop-seat-ab.txt`): the second and third lookups likely hit what the first brought in (inferred) |
| A subject's chain head and `named`'s list in one map entry, through a store over a shared `Kept` record (2026-11-21, `runs/2026-11-21-stop-kept.diff`) | a stop at 40,000 subjects 3.445 against 3.720 µs, U 21 at 10 rounds, but `churn` 1.372 against 1.156 ms (U 92) and `tween-` 2.103 against 2.015 (U 90): every general-path probe reads the head through one more object (studio, `runs/2026-11-21-stop-kept-ab.txt`) |
| `Lanes`' probe methods (`prepare`, `filled`, `current`, `begin`) moved out of the class body and installed on its prototype (2026-11-21) | `probed` 2.598 against 2.391 ms, U 52 of 64 at 8 rounds, then 2.635 against 2.635, U 43 of 100 at 10 (studio, `runs/2026-11-21-lanes-split-ab.txt`, `-ab2.txt`): not shown either way, so they stay in the class |
| Refreshing a bounded off-lane voice's marks from `Lanes.alone`, asked once a subject, rather than from `prepare` (2026-11-21) | `keys` 10k×3 1.695 ms against 1.566 on main and 1.560 refreshed from `prepare`; `fn` 10k×3 4.188 against 3.784 and 3.708 (studio, 6 rounds rotated, U 9 against main, `runs/2026-11-21-offlane-general-3way.txt`). An earlier build that also asked `Object.is(weight, 0)` before whether a voice has a bound read the same rows 8–15% slower there (`-general-ab.txt`) |
| Touching every record a lane reads in a pass before its loop, to take a suspected cache miss out of `one` (2026-11-21) | heatmap lanes `pull` 3.800 against 3.709 ms, slower (msb-uai, 5 rounds, `runs/2026-11-21-heatmap-signal-split.txt`) |
| Building `Named`'s lookup of a long list as a `Set`, from its constructor or a loop, in place of the map of places; batching `stagger`'s calls (2026-11-21) | not built: at 1M subjects a Set reads 69.4 and 66.6 ms against the map's 72.4, and keeps no place to read a delay by; the stagger loop alone is 1.4 ms (studio, 15 rounds, `runs/2026-11-21-cue-wide-places.txt`). A lookup in a built map costs 40 ns a subject, so a table of 1M is cache-bound however it is filled |
| Clearing a rest-less channel's key in a reused `out` to undefined and deleting it only after the voices, if none wrote it, in place of a `delete` each probe (2026-12-10, `runs/2026-12-10-defer-delete.diff`) | ±5%, `churn` 1.264 against 1.211 ms and `swap` 3.307 against 3.115, slower (keiei, 5 rounds, `runs/2026-12-10-defer-delete-ab.txt`). The premise was wrong: at `81d32c94` `FIELDS=1` shows the bench's `out` `[FastProperties]` on `churn` and `keys`, so the `delete` never left it in dictionary mode |

A lane switching a band off at weight 0 costs the `glowl` rows about 3% (teitou, 2026-10-10,
against `da6e613`: `glowl` 1.680 to 1.736 ms), and filling only once did not recover it, so the
repeat fill is not shown to be the cost. `glowc` and `glowkeys` read slower on lanes (3.3 against
3.0 ms, 2026-10-21) though nothing in them runs on a lane, since the flicker still shares one
record that every read points at its subject and back.

## Regressions since v1.8.2 (2026-12-08)

Found by `lineage.sh` against `94aa0604`, bisected with `bisect.sh`, taken apart with
`variants.sh` (one build per perl substitution: `runs/2026-12-08-*`).

- **`Object.hasOwn` on every delta read** (`7b7043bd`, a defect fix: a channel named `toString`
  must not read `Object.prototype.toString`) cost `fn` 1000×3 0.245 → 0.285 ms. `inherited` in
  `src/engine/fold/blank.ts` now asks `hasOwn` only for a function or `Object.prototype` read from
  a plain delta, with the prototype checked once a delta. A helper that also did the read was
  slower than `hasOwn`: each read site needs its own property cache. Checking
  `delta.constructor === Object` instead of the prototype read 10% faster again, but would read a
  field an `Object.create(plain)` delta inherits.
  The prototype check that kept it exact still cost `fn` 15%: `plainDelta` read the prototype
  before anything had read the delta, so V8 could not fold it (variants of the check, one build
  each: `runs/2026-12-08-plain-variants.txt`). Each delta now asks after its first read: `fn`
  1000×3 0.264 → 0.237 ms, 10,000×3 3.074 → 2.675, `role` 4.209 → 3.623, `signal` 5.555 → 4.655,
  against 0.218, 2.661, 3.203 and 4.756 at v1.8.2 (`runs/2026-12-08-plain-late.txt`).
  Then the check went (Mike, 2026-12-08): a kit refuses a channel named for an inherited property,
  and a delta is read as JavaScript reads any object, inherited fields included, as at v1.8.2.
  Medians a frame, rounds overlapping: `fn` 10,000×3 2.845 → 2.684 ms, `role` 4.144 → 3.950,
  `signal` 4.702 → 4.427, `rest` 1.607 → 1.533; `fn` 1000×3, `swap`, `keys` and `tween` flat
  (`runs/2026-12-08-direct-reads.txt`).
- **A full `qualify` every frame a voice is replaced** (`1acf0324`): `retiredWriters` counted only
  laned voices as keeping a channel, not the replacement joining in the same touch. `swap` 5.5 →
  2.8 ms, `swapkeys` 4.5 → 2.0, 10.7 → 2.3 MB a frame.
- **Each step's `elapsed` and `pass` worked out whether read or not** (`0eff383f`) cost `back`
  1000×3 700 kB a frame. Not the call boundaries (TurboFan inlines all of it), not Maglev, not the
  inlining budget, not the stores (writing 0 saves nothing). `tick` now defers them and
  `VoiceSetting` works them out on first read: 3560 → 2874 kB and 1.96 → 1.79 ms a frame, other
  rows flat (`runs/2026-12-08-lazy-step-times.txt`). They are own accessors, not prototype getters,
  so a host's `{ ...setting }` still copies them.

- **A pose-array alias check reading every channel name** (`81241e26`, a defect fix: a host's
  `out` holding one array under two channels must not have both written through it) cost `tween`,
  `tweens`, `weasel` and `keys` 1000×1 20–30%: `exclusiveArray` read `pose[name]` for each name at
  one site, a slow keyed lookup. Only channels whose rest is an array are written in place, so it
  now checks only those (`mix.arrayNames`), and the lane copier names each in its generated code:
  `tween` 0.950 → 0.824 ms, `keys` 1000×1 0.090 → 0.069, against 0.850 and 0.067 at `7eac013f`
  (`runs/2026-12-08-alias-check.txt`).

- **A walk over every voice each frame one retires** (`1acf0324`, `retiredWriters`, which checks
  that something still writes the retired voice's channels) cost `churn` 15% of its frame, asking
  each voice's `calls` afresh. That answer never changes, so the voice keeps it: `churn`
  1.503 → 1.199 ms, `swap` 2.802 → 2.552, `swapkeys` 2.000 → 1.702, against 1.028, 2.288 and 1.549
  at `7eac013f` (`runs/2026-12-08-retired-writers.txt`).
- **Two more walks over every voice a retirement**: the rest of `retiredWriters` (11% of `churn`)
  and `retire` handing its motion to another voice playing it (`5d84478d`, 8%). The mix now notes
  at cue whether any voice there `calls`; with none, `retiredWriters` stops once each lost channel
  has a writer. `retire` looks for another voice only where `mix.playing` counts more than one on
  the motion. `churn` 0.989 → 0.785 ms, against 0.724 at v1.8.2; `swap` and `swapkeys` unchanged
  (`runs/2026-12-08-churn-walks.txt`). In `swap` the only writer left is the voice replacing the retired one, last in
  voice order, so the walk still crossed all 10,000; the voices joining in the same touch are now
  asked first: `swap` 1.883 → 1.751 ms a frame, `swapkeys` and `churn` within noise
  (`runs/2026-12-08-retired-joining.txt`).

- **An object made for the cut each record a seek puts back** (`ebd7efb7`, a defect fix: a seek
  must find a subject at rest where it had rested then, even if it has risen since). `restedBy`
  takes the cut's `seq` and `strict` as arguments instead: `seek` 10,000×3 11,812 → 10,639 kB and
  12.14 → 11.77 ms a frame (`runs/2026-12-08-seek-exclusive.txt`). The rest: its search of past
  spells grew `restedBy` past TurboFan's bytecode limit (`bench/inlines.sh seek:10000:3 restedBy`
  said so), and called, it boxed `restedAt`, `restedSeq` and `t` each record. The search is now a
  function of its own: `seek` 8,985 → 7,576 kB a frame, against 7,586 at v1.8.2
  (`runs/2026-12-08-restedby-inline.txt`). `bench/allocab.sh` with
  `NODE_FLAGS="--no-turbo-inlining --no-maglev-inlining"` charges each allocation to the function
  that makes it, which is how this one was told from what `restore` inlines.

- **A copy of the whole read context each probe of a projection** (`a0c122ac`, a defect fix: a
  probe nested in another projection's read must hand that read its own context back).
  `{ ...reading }` copied every field to put four back; they are now kept in locals: `back`
  1000×3 2,647 → 2,503 kB a frame, against 2,461 at v1.8.2 (`runs/2026-12-08-read-context.txt`).
  Most of the rest is two fields every record gained (`rests`, `restedSeq`), which `back`
  copies a record a subject a frame.

- **`atRest` setting up a read's context before asking whether a probe already answered**
  (`0eff383f` saved and restored `sending` around every `atRest`; `fe18b384` put the probe's answer
  first). The answer is now looked up before the context is touched, since linking a subject
  changes nothing `restsKey` reads: `probed` 10,000×2 2.222 → 1.661 ms, against 1.649 at v1.8.2;
  `rest` 1.401 → 1.304, rounds overlapping (`runs/2026-12-08-atrest-stamp.txt`).
  That put a `Store` lookup in front of every `atRest`, where v1.8.2 answered a laned subject
  from its lanes first: `atRest` 3% of `rest`'s self time then, 12% after. The mix now keeps the
  epoch of its latest stamp and looks up only when it is this one: `rest` 10,000×2 1.278 → 1.128
  ms, against 0.967 at v1.8.2; `probed` within noise (`runs/2026-12-08-rest-stamped.txt`).

- **`blended` grew past TurboFan's bytecode limit** (718 bytes against 460) when it began keeping
  a cell a subject for the selector's `dt`. v1.8.2's was small enough to inline; now its callers
  box the share it returns, and inside it
  `capped` was not inlined and boxed the `dt`. The `dt` is now capped only if the selector reads
  it: 2,378 → 2,221 kB a frame, time within noise (`runs/2026-12-08-blend-lazy-dt.txt`; variants
  that split the cost in `runs/2026-12-08-blend-variants.tsv` and `.txt`). Taking `blended` under 460 bytes
  by moving its writes out (446) did not get it inlined into its caller, and saved nothing more.
  The boxed share, about 230 kB, and `blend` ×1.2 in time are what is left.
  Splitting `blended`'s cache hits from its read (`blendRead`) so the hits inline is no better:
  the read's return is boxed each miss instead, `blend` 10,000×3 3,259 → 3,366 kB a frame, time
  flat (`runs/2026-12-08-blend-split-hits.txt`). Not to retry.
  Nor is a `blendRead` that returns nothing and leaves its read in the blend for `blended` to
  share: `blended` then inlines into `base` and `weigh`, and `blend` is flat in time and kB
  (`runs/2026-12-08-blend-read-in-place.txt`), so the boxed share is not where the 230 kB goes.
  The allocation profile (`allocab.sh`) charges the extra to `signalled`, the lane path, which
  `blended` inlines into; v1.8.2's lane path passed `voice.setting` to the selector and kept no
  per-subject cell. `signalled`'s own additions since (the bound check, the closing `probed`
  block) cost no kB (`runs/2026-12-08-signalled-variants.txt`). Keeping each slot's cell in an
  array, so a lane read skips the `Store` lookup, is flat too
  (`runs/2026-12-08-blend-slot-cells.txt`). Nor did skipping the lane path's cell writes, its
  `SelectorSetting` (passing `voice.setting` as v1.8.2 did), or its lookup move time on keiei
  (`runs/2026-12-08-blend-variants-2.txt`): `nostore`'s 10% did not reproduce, and the lane
  path's cell costs nothing measurable. Not to retry. What is left of `blend` ×1.2 has no lead.

- **About half of what is left is TurboFan's inlining budget.** `main` run with the budgets doubled
  (`AB_NODE_FLAGS_B="--max-inlined-bytecode-size=920 --max-inlined-bytecode-size-cumulative=1840
  --max-inlined-bytecode-size-absolute=10000"`, keiei, 5 rounds) read `swap` −4%, `swapkeys` −5%,
  `rest` −7%, `tween` −3%, `churn` −7%, against gaps of 8–15% to v1.8.2; `blend` +6% in time and
  +60% in kB (`runs/2026-12-08-inline-budget.txt`). The defect fixes grew hot functions until less
  of each frame's call tree fits; no one function is the cause. The CPU profiles show where it
  lands: `atRest`'s body is now `restsNow`, a call of its own, 3.4% of `rest`; `probe` 4.4% of
  `swapkeys` (`runs/2026-12-08-profab-swapkeys-rest.txt`). Shrinking one function, as `probe`
  above, does not free the budget.
  Moving `restsNow`'s fold path into a function of its own, so `atRest` inlines only the lanes'
  answer, is no better: `rest` flat, `probed` +6%, `swapkeys` +1% (`runs/2026-12-08-rest-fold-outlined.txt`).
  Not to retry.

- **`probe` grew 201 → 416 bytes of bytecode** since v1.8.2 (the read context saved around it,
  `endRead`, the rest stamps). Moving its stamps, early-read check, and owner weights out of line
  (309 bytes) changed nothing `read` inlines; `swapkeys` flat, `rest` and `probed` 4–5% slower
  for the extra call (`runs/2026-12-08-probe-tail-out-of-line.txt`). Not to retry.
  `INLINES_REV=<rev> bench/inlines.sh` traces an older build, for comparing.

- **The alias check still 13% of `probed`** after it named only array channels: one call site
  reading `pose[name]` for each name is still a slow keyed lookup. Each mix now generates its own
  check with every array channel's name written in (`createExclusive` in
  `src/engine/fold/blank.ts`, through `written`, so a page whose policy forbids `new Function`
  falls back to the loop): `probed` 10,000×2 2.281 → 1.945 ms, against 1.804 at `7eac013f`
  (`runs/2026-12-08-seek-exclusive.txt`).

- **A key list and a descriptor for every object a record copy meets** (`f10d4c68` and
  `4126df7f`, scour fixes to `clone` in `src/engine/mix/debug/clone.ts`: keep holes, skip
  inherited keys, read a getter once). `Object.keys` made a list an object and
  `Object.getOwnPropertyDescriptor` an object a key; a kB bisect put 0.5 and 1.1 MB of `seek` on
  them. `for…in` checked with `propertyIsEnumerable`, and `__lookupGetter__` for a getter, ask
  the same without allocating: `seek` 10,000×3 10,637 → 8,984 kB, `kept` 10,000×3 6,754 → 6,212
  kB and 7.80 → 7.11 ms, `back` 1000×3 1.082 → 0.876 ms a frame, against 7,583 kB, 7.34 ms and
  0.825 ms at v1.8.2 (`runs/2026-12-08-clone-keys.txt`).

- **`endRead` called at the end of every probe** (`d58b2924`, telling `onWake` of a change made
  inside a read once it ends) cost `tween` 10,000×1 16 B a probe on teitou, 31 → 189 kB a frame
  (a kB bisect, 600 frames), while studio stayed at 25 → 29. With inlining off both allocate the
  same, so it is V8's code for `probe`, not new work: a bare `readDepth--` in its place read 28–32
  kB (`runs/2026-12-08-probe-endread-variants.txt`). Neither a slimmer `endRead` nor `Lanes.filled`
  reading the clock instead of taking it moved it (`runs/2026-12-08-endread-slim.txt`,
  `runs/2026-12-08-filled-reads-clock.txt`; the second is kept, `swapkeys` −5%). `probe` and
  `atRest` now decrement in place and call `endRead` only for the outermost read of a stirred mix:
  31–42 kB (`runs/2026-12-08-probe-endread-guarded.txt`).
- **`Steps.patch` reading voices and removal records from one list** (`cf9d27f0`, a scour fix)
  made each `id` and `sharing` read polymorphic: `patch` 7.9% → 12.4% of `swapkeys`' self time
  against v1.8.2. A `Removal` class in their place was tried before and kept two shapes. Parallel
  arrays, ids and voices with null for a removed one, keep it to one: `swap` 10,000×1 2.654 →
  2.512 ms, rounds apart; `swapkeys` and `churn` within noise (`runs/2026-12-08-steps-parallel.txt`).
- **`churn`'s kB against v1.8.2 depend on the node and the run's length**: 195 → 370 kB a frame on
  teitou over 1,500 frames, but level elsewhere at 600, 1,500 and 3,000 frames (56.6/41.4,
  35.6/30.6, 21.6/24.7), falling with length as setup amortizes. Judge it on teitou.

## Regressions since v1.9.1 (2026-12-10)

Found by `lineage.sh` against v1.9.1 on keiei, every row (`runs/2026-12-10-v1.9.1-vs-51f03d47.txt`),
bisected on kB with `BISECT_ON=kB bench/bisect.sh v1.9.0 <main> <row> 1`. `blend` and `keys-` read
bimodal kB from one commit to the next (2,360 or 2,670; 3,760 or 4,230), so a kB bisect of them names
noise.

- **`relink` allocating per subject** (`e3f0dd8b`, scour core.voice.records D16, D20, D23: a chain
  replaced only after every callback has run, its slot published first). `linkAll`'s two arrays,
  `Steps.patch`'s `wants` array, and a module `WeakSet` add and delete for the in-progress guard,
  each relink. Scratch stacks on the mixer (`linkHeld`, `linkVoices` from `linkTop`; a nested relink
  works above its caller's entries) and a `linking` list in place of the WeakSet: `swapkeys` 2,924 →
  1,140 kB a frame (v1.9.1: 1,132) and 1.965 → 1.544 ms; `swap` 4,190 → 2,385 kB; `seek`
  12,296 → 8,670; `back` 3,559 → 3,197 (`runs/2026-12-10-relink-scratch.txt`).
- **The lane signal read boxed** (`80fa91fe3`, scour core.lanes.pull D16–D31: a stateful lane read
  carried to the general fold). `let base: number | undefined` set inside a `try` stores each weight
  as a heap number, 16 B a subject and voice. A number and a flag: `signal` 3,376 → 2,904 kB a frame,
  6.9 against 7.4 ms (`runs/2026-12-10-signal-unboxed.txt`). v1.9.1 read 2,432; the rest predates
  this branch.
- **Record fields begun as `undefined`** (`da0b225b7`, scour core.fold.contribution D26, D29, D31:
  `deltaWeight` and `steppedFrom` carried through snapshots). `wholeRecord` gave both `undefined`,
  then each probe wrote a double into them, boxed every time: 16 B a subject and voice. NaN marks
  none instead: `signal` 3,079 → 2,617 kB a frame (`runs/2026-12-10-nan-sentinels.txt`). A record
  field that will hold a number starts as one, as `stepped: -0` already says.
- **`keyCopy` building a `WeakMap` for every sample** (`92c186b65`, scour core.motion.patch D16, D21,
  D22: nested matrix rows copied). Each sampled array took a map and a `forEach` closure, flat or
  not. A flat array goes to `arrayCopy` as before: `keys-` 4,700 → 3,759 kB a frame (v1.9.1: 3,761)
  (`runs/2026-12-10-keycopy-flat.txt`).
- **`relink`'s first record, and `chain()` grown** (`e3f0dd8b`, the same scour core.voice.records
  fix). Ms bisects of `swap`, `blend` and `kept` from v1.9.0 all stepped at its merge, `68cc4698d`
  (`swap` 2.79 → 3.96 ms on teitou). A new subject's stub, published before callbacks run, was
  dropped once its chain linked: a projection made one a subject a frame, 289 of 1,992 MB sampled in
  `back`. It is kept as `linkSpare` unless a callback was handed it. The re-entrant check `chain()`
  had gained moves into `relink`, so `chain()` is v1.9.1's size again; rows with no new subjects
  sped up too, so the smaller `chain()` likely bought most of the ms (not split out). Against v1.9.1, ms `blend` ×1.46 → 1.02, `kept` 1.54 → 1.15, `keys-` 1.45 →
  1.13, `seek` 1.33 → 1.14, `role` 1.31 → 1.20; kB `back` 1.31 → 1.11
  (`runs/2026-12-10-relink-spare.txt`). `swap` stays ×1.39 ms at level kB.
- **`borrow`'s WeakSet** (`a6b18f96f`, keep nested folds from replacing the outer read state).
  Every read of a sharing voice added its record to a module WeakSet and deleted it after:
  `borrowed.add` was 7.6% of `swap`'s self time. A stack, as callers give back in `finally`.
  With the stub fix, the 25-row run against v1.9.1 on teitou reads ms `kept` ×1.10, `blend` 1.01,
  `keys-` 1.11, `swap` 1.20, `seek` 1.13, `role` 1.20; `back` kB 1.10
  (`runs/2026-12-10-v1.9.1-vs-borrow-stack.txt`, against `runs/2026-12-10-v1.9.1-vs-5f46549e.txt`).
- **`remember` searching for a paused frame on every snapshot** (scour core.history, keep the seed
  before the oldest paused frame). `firstAt` and two binary searches, one with a fresh closure,
  ran for every snapshot taken; only a snapshot at the frame's time or later can be pruned. Now
  guarded on the newest snapshot's time (`e1f7d94ee`). `remember` was 242 → 426 MB sampled over 150
  frames of `seek`, the largest part of its ×1.12 kB. The guard: `seek` 8,516 → 7,819 kB a frame,
  10.09 ms both (teitou, `runs/2026-12-10-remember-guard-seek.txt`).
- **Absent channels checked with `Object.hasOwn` on every probe** (`c8822bbb7`, `2cedb71bd`, scour
  core.fold: omit a resting channel rather than write `undefined`, reuse no frozen or rest array).
  `foldWith` called `hasOwn` for each channel with no rest, and `copyLaned` and `exclusive` called
  `hasOwn`, `isFrozen` and `Set.has` before reusing a held array: `copyLaned` was 3.6 → 10.6% of
  `keys` 1000's self time. A `key in pose` miss now skips the absent case, and the reuse tests
  compare against each rest as a bound constant, with `hasOwn` and `isFrozen` last. Ms ×0.89–0.94
  on every row tried (`keys`, `tweens`, `weasel`, `churn`, `glowb`, `probed`), kB level (msb-uai,
  `runs/2026-12-10-absent-checks.txt`). Then `isFrozen` dropped: a frozen array's first store
  throws before any is changed, so the reuse catches it and makes a new array (`overwrite` in
  `fold/blank.ts`, and `filled`). Ms ×0.93–0.97 more on the same rows, `swap` level
  (`runs/2026-12-10-frozen-catch.txt`).

## Regressions since v1.11.0 (2026-12-16)

On teitou, solo, 5 rounds of 30 frame rows and the start rows: `34d8cee25` read 1.05× v1.11.0 by geometric mean,
`named`, `rest`, `role`, `signal` and `rated` worst at 1.10 to 1.12
(`runs/2026-12-16-v1.11.0-vs-34d8cee25.txt`); with the fix below, 1.03×
(`runs/2026-12-16-v1.11.0-vs-short-sampled.txt`). The batch's own benches missed it: their base, `233f3d25d`,
already had it. Time a release against the last release.

- **`Mixer.sampled` too long to inline** (`500947b53`, the `grid` merge): every probe reads the time through
  this getter, and at 110 bytes of bytecode V8 called it, boxing the double it answers, 16 B a probe on a mix
  with no grid (`runs/2026-12-16-sampled-allocs.txt`, `runs/2026-12-16-bisect-tween-kb.txt`). The gridded
  case is now a method of its own: `tween` 10,000×1 171 → 13 kB a frame, as at v1.11.0.

- **The mix's gain asked of the host for every subject** (`1834deee1`, a defect fix: scale clamped weights by
  `mix.gain`): `gather.ts` and `keys/fill.ts` called `host.gain()` once a subject a voice. The lanes now hold it
  in a field `setGain` writes. `role` 10,000×3 1.07 → 0.99 of v1.11.0, `blend` 1.07 → 1.03
  (`runs/2026-12-16-role-gain-variants.txt`, `runs/2026-12-16-v1.11.0-vs-lane-gain.txt`; the commit by
  `runs/2026-12-16-bisect-role-keys.txt` and `runs/2026-12-16-bisect-role-merge.txt`).
- **`shownAt` asking `holdsFirstAt(now)` for every subject** (`a0822c0d3`, hold a staggered subject's first frame
  running back): only a subject before its start needs the answer, and the call boxes `now`. Asked only then,
  `rated` 1,000×3 1,244 → 1,194 kB a frame (1,181 at v1.11.0) and 1.056 → 1.027 in ms, `keys-` 1.036 → 1.008
  (`runs/2026-12-16-rated-first-frame-ab.txt`).
- **What was left then was `signal` at 1.07, its rounds overlapping, and `glow` at 1.04**, with no one cause found.
- **Two scour landings slowed every probe** (2027-01-01, `runs/2027-01-01-main-slowdown-instructions.txt`, counts per frame of
  `tween` 10,000×1, 27 M before). `0061ac908` compared five callbacks of every stock channel in the kit at each probe, 3.0 M; only
  channels some voice has written are compared now, 1.7 M. A host may replace one between two probes, so the rest stays. A compare
  written out for each of the first two channels, so that V8 sees one shape at each, saves 0.4 M more and was left out. `2f72583f1`
  asked each probe whether the frame's fill had failed, 1.0 M, now read from `filledAt`; its `try` around the fill loop costs 0.35 M
  and delivers a throw to its own subject. Together, on keiei: `tween` 1.406 → 1.232 ms and `spring` 1.822 → 1.722, `fn` flat.
- **3.2.0 slowed every row timed again** (2026-12-31, keiei, seven rounds). Through 3.1.1, `fn` 10,000×3, `spring` 10,000×1 and `signal`
  10,000×3 read 0.99–1.05× v1.11.0 by mean; 3.2.0, 3.3.0 and `0067d2175` read 1.08–1.19×. Bisected by median frame to two fixes:
  - `33984cdda` (a channel's `copy` replaced while the mix runs is used) took `spring` up about 5%: it asks `reusesHeld` for every
    subject. Keeping the answer with the methods it was given for (`Reuse`) took `fn` from 1.08 to 1.02× 3.1.1 (U 7), and `spring` only
    from 1.11 to 1.10 (U 13) (`runs/2026-12-31-v3.2.0-bisect-last-and-reuse-ab.txt`). Moving the making of a new array out of `filled`
    took `spring` from 1.09 to 1.06 (U 7, `runs/2026-12-31-copyout-split-and-weight-marker.txt`). Why it helps isn't known: V8 inlines
    `filled` with or without it (`runs/2026-12-31-copyout-inlining.txt`).
  - `7c5b77a3a` (a mix stays awake for a follower easing a subject no longer read) took `signal` up 4–5% (U 7): its `reading.weight`
    marker took `base` (`fold/weigh.ts`) from 409 bytes of bytecode past the 460 V8 will inline, so each call boxed `now` and the weight,
    32 B a subject and voice. `signal`'s kB shows it: each run is near 2,437 or 3,381 kB a frame, and the median frame follows, about 0.4 ms
    apart. 3.1.1 draws either; after that commit every run was 3,381. Taking the marker off a later tree had cleared it wrongly, as `base`
    had by then outgrown the limit without it. With its rare paths moved out, `base` is 383 bytes, and `signal` went from 1.064 to
    1.003× 3.1.1 (U 10 of 7 rounds, under 9 being significant; `runs/2026-12-31-base-inlined-ab.txt`).
    One double is still boxed, 2,915 kB in most runs. It is not the marker, its `finally`, the step weight or `confirmSample`
    (`runs/2027-01-01-signal-variants.txt`).
  - **Whether V8 inlines `base` turns on what it inlined first, so its size alone doesn't settle it.** V8 stops inlining into a function at
    920 bytes of bytecode in all. Where it compiles `signalled` (272) by itself it takes in `signal` (382), and `base` (399) no longer
    fits: `now` and the weight are boxed each call. Where `signalled` goes into `one` instead, `signal` keeps `base` and one box fewer is made. In
    eight traced runs of `main` the four that did the first read about 3,380 kB a frame and the four that did the second 2,900. A copy of
    `base` for lanes that took no double and left its read in `Lanes.arg` (`laneBase`, `68d9e48e0`, backed out) boxed neither in either
    order: 12 runs of 12 at 2,901–2,922, where `main` was 6 and 6, and at 1,600 frames 16 of 16 where `main` was 11 and 5 (`runs/2027-01-01-signal-boxes.txt`).
  - **The last box was one `base` picked by a ternary between the signal's read and the blend's.** With each branch of `laneBase` writing its own
    read to `Lanes.arg`, `signal` read 2,433 kB a frame where it had read 2,917, level with v3.1.1's best of about 2,440. Two rounds each, at 600
    frames (end of the same file). It was not `callFor`'s `lag`, `confirmSample`, `carryLaneBase`, the clock's rounding in `mix.sampled`, or what
    `primeLaned` and `call` ask of `provisional`: each was taken off.
  - **Boxing is not what makes `signal` slower than 3.1.1.** With every box gone its median frame is 1.155× 3.1.1, where `main` is 1.139: no
    difference the rounds can show (keiei, 1,600 frames, 7 rounds, `runs/2027-01-02-signal-unboxed-ab.txt`). 3.1.1 was the fastest in every round
    while allocating the most, 3,380 kB a frame against 2,430. `main`'s own high and low runs didn't differ in median frame either.
    So `laneBase` was backed out: about 50 lines, half of them a second copy of `base`, for no time. An app that minds garbage more than we
    measured could want it back.
  - **How often a build lands high depends on the run's length and the job.** The slowdown fix (`4ce7348d6`) changed nothing at 600
    frames, 12 high runs of 16 before it and 13 after, but at the 1,600 the timing used it took them from 4 of 16 to 12 (2 of those between
    the levels), and from 2 of 7 to 7 in the timing itself. So it did cost `signal` something, through what V8 inlined and not the work it
    added. v3.1.1 was high in 0 of 16 runs, 10 of 12 and 8 of 16 in three jobs. Count with `bench/boxes.sh`, a dozen runs or more, at the
    length being timed, and compare only within one job.
  - `fn` read 1.09 in that run, not the 1.02 above, and `spring` 1.075. Neither has a function that outgrew the limit since 3.1.1 to
    blame (`bench/toolong.sh`, `runs/2027-01-01-toolong-v3.1.1.txt`): `call` (`lanes/keys/fill.ts`) did, but 3.1.1 never inlined it
    either, and at 458 bytes it still isn't.
  - **`fn`'s rest is the price of a fix, and stays.** At 1,600 frames, where rounds are far steadier than at 300, it reads 1.079× 3.1.1
    (U 0 of 9 rounds, `runs/2027-01-01-fn-1600-frames.txt`), 1.05 of it from `2d629783c` (a sample a fill made counts toward `dt` only once
    a probe reads it; `runs/2027-01-01-fn-commits-in-dd51bdbb8.txt`). That commit also boxed a double, which the next one undid. What is
    left is 3% more instructions, spread over five places of 0.3 to 0.9% each: raising the flag, checking it, `primeLaned` asking it, the
    probe's stamp, and the `try` round the patch call (`runs/2027-01-01-fn-bookkeeping-instructions.txt`, `bench/varcount.sh`). Without them
    a patch is handed a wrong `dt`. Leaving the flag up between fills, to save a store, gained nothing (U 55 of 11 rounds,
    `runs/2027-01-01-fn-flag-left-up-ab.txt`).
  - **`spring` is back within 5%.** At 1,600 frames it is level with 3.1.1 through `d2ec3a55f` and 1.089 at 3.2.0
    (`runs/2027-01-01-spring-1600-frames.txt`). Five things a probe does for each subject made up what the two fixes above had left
    (`runs/2027-01-01-spring-additions-instructions.txt`), the largest `filled` asking `Reuse`, which meets every shape a channel has in one
    place. Written into the compiled copier, one place a channel, the same five comparisons took `spring` from 1.063 to 1.038 (U 0 of 9
    rounds) and `tween` 10,000×1 from 1.097 to 1.033 (U 2; `runs/2027-01-01-reuse-in-copier-ab.txt`). Writing `stampRead` out by hand
    looked 1% better in one count and level in the next.
- **Look at kB before ms.** A row whose kB a frame steps by 16 B a subject and voice has a double newly boxed: list what V8 refuses for
  size at both builds with `bench/toolong.sh`, and size a function with `bench/bytecode.sh`. The sampling heap profiler can't tell, as
  both builds box alike under it.
- **Time a bisect on a node whose rounds are steady.** On a shared msb-uai one build's `signal` rounds ranged 4.8 to 9.1 ms, and that run
  seemed to clear a commit that keiei then named.
- **A bisect on ms is only as good as its node is steady.** `signal`'s read v1.11.0 at 4.28 ms and later builds at
  3.75 as teitou sped up, and named the last build timed before that
  (`runs/2026-12-16-bisect-rated-glow-signal.txt`). Check a culprit against what it changes, and settle it
  with an interleaved `bench/lineage.sh`; a kB bisect does not have this problem.

## Still allocating

Numbers that are still boxed on their way out: a role's `gatherInto`, a crowd's `KeyRows.fold`,
and what `host.signal` returns. Under `from: 'current'`, `keep` still copies a pose a probe into
`out`. None is timed.
