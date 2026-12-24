# core.types.watch: saturation

Repeated blind reviews of the area `core.types.watch` (1 file, 322 lines) at the frozen commit
`20d1678c89`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.72). The next defect should cost about $0.28. `skulkr scour report core.types.watch` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.22 |    $0.11 |     1.1 |
|   2 | codex  |        4 |   3 |        5 |   4 |   1 |        6.5 |    1.5 |    44.4% | $0.22 |    $0.09 |     1.3 |
|   3 | codex  |        3 |   2 |        7 |   5 |   2 |       11.2 |    4.2 |    39.7% | $0.24 |    $0.10 |     1.3 |
|   4 | codex  |        4 |   3 |       10 |   7 |   3 |       16.1 |    6.1 |    41.9% | $0.21 |    $0.09 |     1.1 |
|   5 | codex  |        3 |   1 |       11 |   7 |   3 |       17.5 |    6.5 |    36.0% | $0.21 |    $0.10 |     1.1 |
|   6 | codex  |        3 |   0 |       11 |   6 |   3 |       16.0 |    5.0 |    26.3% | $0.20 |    $0.12 |     1.2 |
|   7 | codex  |        5 |   0 |       11 |   4 |   3 |       13.3 |    2.3 |    13.3% | $0.19 |    $0.14 |     1.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        20 |       29 |       40.5 |   11.5 |    20.2% |       – |
| all sources | Chao2     |        20 |       29 |        7.0 |   11.5 |    20.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                          | where                                                                        | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------|------:|------:|----------|
| D1  | The watched subject list retains old subjects across frames with no reads                                       | src/types/watch.ts:69 (Watched.subjects)                                     |     – |     0 | medium   |
| D2  | Registry notifications also report mixes explicitly closed by the host                                          | src/types/watch.ts:26 (RegistryChange)                                       |     – |     0 | low      |
| D3  | Hold.step can throw for a paused mix                                                                            | src/types/watch.ts:182 (Hold.step)                                           |     – |     0 | medium   |
| D4  | A hold does not defer seek on a mix attached to a shared transport.                                             | src/types/watch.ts:163 (Hold)                                                |     – |     0 | low      |
| D5  | Watching removes pull's capacity bound for iterable subjects.                                                   | src/types/watch.ts:62 (Watched.watch)                                        |     – |     0 | medium   |
| D6  | Debugger reads can reach behind now without recorded history.                                                   | src/types/watch.ts:81 (Watched.read)                                         |     – |     0 | low      |
| D7  | One debugger subscriber can erase another subscriber's frame data.                                              | src/types/watch.ts:130 (WatchedFrame.probed)                                 |     – |     0 | medium   |
| D8  | A held debugger frame reports synthetic host time.                                                              | src/types/watch.ts:128 (WatchedFrame.timestamp)                              |     – |     0 | medium   |
| D9  | Reading a dropped mix through its watcher changes the mix's known subjects                                      | src/types/watch.ts:86 (Watched.read)                                         |     – |     0 | low      |
| D10 | A watched mix's default read throws if called before the mix's first sync                                       | src/types/watch.ts:86 (Watched.read)                                         |     – |     0 | low      |
| D11 | A watched pose can be missing methods that its type promises                                                    | src/types/watch.ts:153 (Probed.pose)                                         |     – |     0 | medium   |
| D12 | The Registry.history docs leave out the default history that transport creation applies                         | src/types/watch.ts:22 (Registry.history)                                     |     – |     0 | low      |
| D13 | Pulled.columns is typed as always present, but the host can omit it                                             | src/types/watch.ts:163 (Pulled.columns)                                      |     – |     0 | medium   |
| D14 | When a channel holds an object that cannot be cloned, several watchers share one mutable pose value             | src/types/watch.ts:152 (Probed.pose)                                         |     – |     0 | low      |
| D15 | Watched pull snapshots include stale, unwritten values left in the tails of reused buffers                      | src/types/watch.ts:162 (Pulled.columns)                                      |     – |     0 | low      |
| D16 | Cloned maps and sets are typed as keeping their entries' original prototypes, which cloning does not preserve   | src/types/watch.ts:167 (Cloned)                                              |     – |     0 | medium   |
| D17 | Watched.held is typed as always a boolean, but supported older mixes do not have the property                   | src/types/watch.ts:94 (Watched.held)                                         |     – |     0 | low      |
| D18 | The Registry docs leave out the option to opt a mix out of the debugger listing                                 | src/types/watch.ts:8 (Registry)                                              |     – |     0 | low      |
| D19 | Cloned types a watched Node Buffer as keeping its Buffer methods, which cloning does not preserve               | src/types/watch.ts:169 (Cloned)                                              |     – |     0 | low      |
| D20 | Registry entries accept subjects of the wrong type                                                              | src/types/watch.ts:15 (Registry.entries)                                     |     1 |     2 | medium   |
| D21 | Cloned pose types promise inherited class getters that snapshots omit                                           | src/types/watch.ts:213 (Cloned)                                              |     1 |     4 | medium   |
| D22 | Watched pose types erase callable data that the snapshot actually retains                                       | src/types/watch.ts:197 (Probed.pose), src/types/watch.ts:213 (Cloned)        |     2 |     3 | low      |
| D23 | Cloned types Float16Array snapshots as never                                                                    | src/types/watch.ts:225 (Cloned)                                              |     2 |     1 | low      |
| D24 | The mark range documentation omits marks already passed before a clock reversal                                 | src/types/watch.ts:105 (Watched.marks)                                       |     2 |     1 | low      |
| D25 | Watched poses promise structuredClone semantics for enumerable symbol keys, but the snapshots retain those keys | src/types/watch.ts:194 (Probed.pose)                                         |     3 |     2 | medium   |
| D26 | The watched subject list includes subjects of voices that are still pending                                     | src/types/watch.ts:84 (Watched.subjects)                                     |     3 |     2 | low      |
| D27 | Watched kinds can contain a synthesized vector kind                                                             | src/types/watch.ts:67 (Watched.kinds)                                        |     4 |     4 | low      |
| D28 | A retained entry's watch and hold methods omit the closed-mix exception                                         | src/types/watch.ts:82 (Watched.watch), src/types/watch.ts:117 (Watched.hold) |     4 |     3 | low      |
| D29 | Registry-added history loses its provenance across copies of blits                                              | src/types/watch.ts:144 (WatchedHistory.added)                                |     4 |     1 | low      |
| D30 | Hold.setGrid rejects the original typed mix it is meant to configure                                            | src/types/watch.ts:314 (Hold.setGrid)                                        |     5 |     1 | medium   |
