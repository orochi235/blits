# core.mix.debug.watch: saturation

Repeated blind reviews of the area `core.mix.debug.watch` (4 files, 782 lines) at the frozen commit
`5ffda08637`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (8.5%). The next defect should cost about $0.20. `skulkr scour report core.mix.debug.watch` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       19 |  19 |       19 |  19 |   0 |          – |      – |        – | $0.34 |    $0.02 |     3.9 |
|   2 | codex  |       16 |   5 |       24 |  12 |  12 |       27.0 |    3.0 |    11.1% | $0.32 |    $0.03 |     2.9 |
|   3 | codex  |       14 |   2 |       26 |   9 |  10 |       28.7 |    2.7 |     8.5% | $0.29 |    $0.04 |     2.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       26 |       28.7 |    2.7 |     8.5% |       – |
| all sources | Chao2     |         3 |       26 |        3.0 |    2.7 |     8.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                       | where                                                                | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------|------:|------:|----------|
| D1  | Watching a pull can throw after its output has already been written                                          | src/engine/mix/debug/tap.ts:113 (tap)                                |     1 |     3 | medium   |
| D2  | Watched pulls can report a different buffer from the one the engine wrote                                    | src/engine/mix/debug/tap.ts:109 (tap)                                |     1 |     2 | medium   |
| D3  | A reentrant probe can be overwritten while the tap delivers the preceding frame                              | src/engine/mix/debug/tap.ts:212 (readyFrame)                         |     1 |     1 | medium   |
| D4  | A second watch with the same callback replaces the first subscription                                        | src/engine/mix/debug/tap.ts:141 (tap)                                |     – |     0 | medium   |
| D5  | A held frame seek accepts paged-out frames that have never been prepared                                     | src/engine/mix/debug/hold.ts:70 (pin)                                |     – |     0 | medium   |
| D6  | A step can overshoot when it replays a rate increase                                                         | src/engine/mix/debug/hold.ts:171 (hold.step)                         |     2 |     2 | medium   |
| D7  | A held sync reports virtual time as the host timestamp                                                       | src/engine/mix/debug/hold.ts:122 (hold)                              |     1 |     1 | medium   |
| D8  | Collecting a dropped watched mix leaves its transport permanently tapped                                     | src/engine/mix/debug/watch.ts:49 (registry finalizer)                |     – |     0 | low      |
| D9  | A registry listener can receive gone before add for the same mix                                             | src/engine/mix/debug/watch.ts:74 (tell)                              |     – |     0 | medium   |
| D10 | A dropped registry entry can acquire a hold on a transport it no longer plays on                             | src/engine/mix/debug/watch.ts:151 (register)                         |     – |     0 | medium   |
| D11 | Reading a dropped mix at its frozen time throws through its registry entry                                   | src/engine/mix/debug/watch.ts:150 (register)                         |     – |     0 | medium   |
| D12 | Stepping or seeking does not deliver a pending watched frame                                                 | src/engine/mix/debug/hold.ts:157 (hold.seek and hold.step)           |     – |     0 | medium   |
| D13 | Watching can make a probe throw on an unrelated property of its output object                                | src/engine/mix/debug/tap.ts:247 (copy)                               |     – |     0 | low      |
| D14 | A watched subject probed or pulled before the first sync is unknown without a watcher                        | src/engine/mix/debug/watch.ts:149 (register)                         |     – |     0 | medium   |
| D15 | A step after a pending rebase advances two frame numbers                                                     | src/engine/mix/debug/hold.ts:55 (at)                                 |     – |     0 | medium   |
| D16 | An old registry unsubscribe can remove a later subscription                                                  | src/engine/mix/debug/watch.ts:65 (registry.on)                       |     – |     0 | low      |
| D17 | Watching a pull can report subjects in the wrong order.                                                      | src/engine/mix/debug/tap.ts:113 (tap)                                |     – |     0 | medium   |
| D18 | Driving out of a reverse seek postpones the clock handoff until the hold is freed.                           | src/engine/mix/debug/hold.ts:94 (hold)                               |     – |     0 | medium   |
| D19 | A paused hold accumulates an unbounded history of frames at the same timestamp.                              | src/engine/mix/debug/hold.ts:120 (hold.sync)                         |     1 |     2 | high     |
| D20 | Dropping a watched mix strands its last frame.                                                               | src/engine/mix/debug/tap.ts:42 (fit)                                 |     – |     0 | medium   |
| D21 | Taking a hold throws with a valid frozen tape.                                                               | src/engine/mix/debug/hold.ts:83 (hold)                               |     – |     0 | low      |
| D22 | Repeated reads within one frame discard the preceding frame's subjects.                                      | src/engine/mix/debug/tap.ts:212 (readyFrame)                         |     – |     0 | medium   |
| D23 | Taking a hold skips wake listeners on the held mixes.                                                        | src/engine/mix/debug/hold.ts:207 (hold)                              |     – |     0 | medium   |
| D24 | A held transport accepts invalid negative rates that fail asynchronously on release.                         | src/engine/mix/debug/hold.ts:94 (hold)                               |     – |     0 | medium   |
| D25 | Editing a drained event changes the pending watched frame.                                                   | src/engine/mix/debug/tap.ts:121 (tap)                                |     1 |     3 | medium   |
| D26 | A host ramp issued from an onSeek listener bypasses a hold.                                                  | src/engine/mix/debug/hold.ts:47 (later)                              |     1 |     2 | medium   |
| D27 | An invalid sync delivers a watched frame before rejecting its timestamp.                                     | src/engine/mix/debug/tap.ts:42 (fit)                                 |     – |     0 | medium   |
| D28 | Early primitive reads accumulate for the lifetime of the mix.                                                | src/engine/mix/debug/early-reads.ts:13 (readEarly)                   |     1 |     3 | medium   |
| D29 | Registry notifications can arrive out of order across different copies of blits.                             | src/engine/mix/debug/watch.ts:84 (tell)                              |     1 |     3 | medium   |
| D30 | A watcher can execute a seek or step after freeing the hold.                                                 | src/engine/mix/debug/hold.ts:171 (hold, handle.seek and handle.step) |     1 |     3 | medium   |
| D31 | A queued frame seek can lose its prepared paged frame target.                                                | src/engine/mix/debug/hold.ts:77 (hold, pin)                          |     1 |     3 | medium   |
| D32 | Watching mixes from two copies can disable frame delivery on a shared transport.                             | src/engine/mix/debug/tap.ts:37 (fit)                                 |     1 |     1 | medium   |
| D33 | Two copies can take simultaneous holds on the same transport.                                                | src/engine/mix/debug/hold.ts:23 (hold)                               |     1 |     2 | medium   |
| D34 | A dropped mix retains strong references to watched subjects after their frames expire.                       | src/engine/mix/debug/tap.ts:69 (ageEach)                             |     1 |     3 | medium   |
| D35 | Reading a dropped mix through the registry mutates its live subject state.                                   | src/engine/mix/debug/watch.ts:171 (register, entry.read)             |     1 |     2 | medium   |
| D36 | Registry entries disagree about how a shared transport acquired its history.                                 | src/engine/mix/debug/watch.ts:142 (register, entry.history)          |     1 |     2 | low      |
| D37 | Finite debugger rates and timestamps can corrupt a hold's clock.                                             | src/engine/mix/debug/hold.ts:137 (hold, held.sync)                   |     1 |     1 | low      |
| D38 | A running hold can write jump entries to the tape.                                                           | src/engine/mix/debug/hold.ts:89 (hold)                               |     1 |     1 | medium   |
| D39 | A rejected debugger seek delivers the current watched frame prematurely.                                     | src/engine/mix/debug/hold.ts:174 (hold, handle.seek)                 |     1 |     2 | low      |
| D40 | A watched pull can report different subjects from those it sampled because it rereads the input array slots. | src/engine/mix/debug/tap.ts:151 (tap)                                |     2 |     2 | low      |
| D41 | A backward seek retains reads from the discarded frame.                                                      | src/engine/mix/debug/tap.ts:208 (recent)                             |     2 |     1 | medium   |
| D42 | A clock change pending before the hold can execute after later clock changes.                                | src/engine/mix/debug/hold.ts:56 (later)                              |     2 |     2 | medium   |
| D43 | A host seek starts a new frame without delivering the previous watched frame.                                | src/engine/mix/debug/tap.ts:37 (fit)                                 |     2 |     1 | medium   |
| D44 | A probe snapshot can capture a pose written by the previous frame's watcher.                                 | src/engine/mix/debug/tap.ts:134 (tap)                                |     3 |     1 | low      |
| D45 | Reading a listed mix at the default time before its first sync throws.                                       | src/engine/mix/debug/watch.ts:169 (register)                         |     3 |     1 | low      |
