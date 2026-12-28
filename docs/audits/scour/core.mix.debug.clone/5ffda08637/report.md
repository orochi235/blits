# core.mix.debug.clone: saturation

Repeated blind reviews of the area `core.mix.debug.clone` (2 files, 787 lines) at the frozen commit
`5ffda08637`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D94 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.23. `skulkr ledger report core.mix.debug.clone` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       13 |   5 |       16 |  16 |   0 |          – |      – |        – | $0.17 |    $0.01 |     1.9 |
|   2 | codex  |       15 |   2 |       22 |  10 |  12 |       24.1 |    2.1 |     8.7% | $0.17 |    $0.02 |     1.9 |
|   3 | codex  |       11 |   2 |       25 |  10 |   8 |       29.2 |    4.2 |    11.8% | $0.16 |    $0.02 |     1.6 |
|   4 | codex  |        8 |   6 |       28 |  12 |   7 |       35.7 |    7.7 |    16.3% | $0.41 |    $0.03 |     2.1 |
|   5 | codex  |       13 |   5 |       37 |  20 |   8 |       57.0 |   20.0 |    25.6% | $0.50 |    $0.04 |     2.7 |
|   6 | codex  |       14 |   2 |       39 |  16 |  11 |       48.7 |    9.7 |    16.5% | $0.46 |    $0.05 |     2.5 |
|   7 | codex  |        2 |   1 |       40 |  17 |  11 |       51.3 |   11.3 |    18.2% | $0.23 |    $0.05 |     1.3 |
|   8 | codex  |        3 |   1 |       41 |  18 |  11 |       53.9 |   12.9 |    19.6% | $0.21 |    $0.06 |     1.0 |
|   9 | codex  |        2 |   1 |       42 |  19 |  11 |       56.6 |   14.6 |    21.0% | $0.24 |    $0.06 |     1.3 |
|  10 | codex  |        1 |   0 |       42 |  19 |  11 |       56.8 |   14.8 |    21.3% | $0.22 |    $0.07 |     1.0 |
|  11 | codex  |        4 |   2 |       44 |  21 |  11 |       62.2 |   18.2 |    23.5% | $0.23 |    $0.07 |     1.2 |
|  12 | codex  |        2 |   0 |       44 |  20 |  12 |       59.3 |   15.3 |    22.0% | $0.28 |    $0.07 |     1.3 |
|  13 | codex  |        3 |   1 |       45 |  21 |  11 |       63.5 |   18.5 |    23.0% | $0.24 |    $0.08 |     1.2 |
|  14 | codex  |        4 |   2 |       47 |  23 |  11 |       69.3 |   22.3 |    24.6% | $0.34 |    $0.08 |     2.0 |
|  15 | codex  |        3 |   0 |       47 |  22 |  12 |       65.8 |   18.8 |    22.9% | $0.25 |    $0.09 |     1.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        5 |        6.2 |    1.2 |    25.7% |       – |
| all sources | Chao2     |        18 |       56 |       15.0 |   17.8 |    17.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                          | where                                                       | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------|------:|------:|----------|
| D1  | Falling back to structuredClone reads output getters twice                                                      | src/engine/mix/debug/clone.ts:17 (clone)                    |     1 |     3 | medium   |
| D2  | The fast clone copies inherited enumerable properties                                                           | src/engine/mix/debug/clone.ts:116 (copied)                  |     – |     0 | low      |
| D3  | Copying a typed array can keep the original bytes shared                                                        | src/engine/mix/debug/clone.ts:150 (viewCopy)                |     – |     0 | medium   |
| D4  | A log with only an initial entry can emit once while paused and pass                                            | src/engine/mix/debug/drivercheck.ts:214 (checks)            |     1 |     2 | medium   |
| D5  | The size check can miss a cache that leaks one item per frame                                                   | src/engine/mix/debug/drivercheck.ts:289 (checks)            |     5 |     2 | medium   |
| D6  | Driver comparisons accept renamed undefined-valued output fields                                                | src/engine/mix/debug/drivercheck.ts:190 (checks)            |     – |     0 | medium   |
| D7  | Driver comparisons reject matching NaN output                                                                   | src/engine/mix/debug/drivercheck.ts:190 (checks)            |     – |     0 | medium   |
| D8  | Branch replay can select a future that predates the check                                                       | src/engine/mix/debug/drivercheck.ts:380 (seeksAgain)        |     3 |     1 | medium   |
| D9  | The fast array clone turns a deleted element into an own undefined entry                                        | src/engine/mix/debug/clone.ts:106 (copied)                  |     – |     0 | low      |
| D10 | Snapshot fallback drops enumerable fields from reactive arrays                                                  | src/engine/mix/debug/outputs.ts:22 (plainCopy)              |     2 |     2 | medium   |
| D11 | Baseline array compression drops enumerable fields                                                              | src/engine/mix/debug/outputs.ts:96 (Baseline.at)            |     1 |     3 | medium   |
| D12 | The fast array clone drops named array properties.                                                              | src/engine/mix/debug/clone.ts:100 (copied)                  |     1 |     1 | low      |
| D13 | Sampling output during the size check can swamp the leak measurement.                                           | src/engine/mix/debug/drivercheck.ts:287 (checks)            |     2 |     1 | medium   |
| D14 | A number-only forward seek can advance past the requested frame when the clock is held.                         | src/engine/mix/debug/drivercheck.ts:96 (run.seek)           |     2 |     3 | medium   |
| D15 | Snapshot fallback fills sparse-array holes with own undefined entries.                                          | src/engine/mix/debug/outputs.ts:19 (plainCopy)              |     1 |     3 | medium   |
| D16 | The fast clone accepts proxies that structuredClone rejects.                                                    | src/engine/mix/debug/clone.ts:112 (copied)                  |     1 |     2 | medium   |
| D17 | A numeric-looking array property can replace a hole in the fast clone.                                          | src/engine/mix/debug/clone.ts:101 (copied)                  |     – |     0 | low      |
| D18 | The pause check misses new events emitted by cumulative outputs nested inside objects.                          | src/engine/mix/debug/drivercheck.ts:214 (checks)            |     – |     0 | medium   |
| D19 | Scene accessors that use private state throw when the checker reads them.                                       | src/engine/mix/debug/drivercheck.ts:130 (checkDriver)       |     2 |     2 | medium   |
| D20 | The size check flags a bounded history buffer at a supported slow rate.                                         | src/engine/mix/debug/drivercheck.ts:282 (checks)            |     1 |     4 | medium   |
| D21 | Driver checks can hang on an accepted frame count.                                                              | src/engine/mix/debug/drivercheck.ts:155 (checks)            |     – |     0 | low      |
| D22 | Driver comparisons report matching cyclic plain outputs as throws.                                              | src/engine/mix/debug/drivercheck.ts:190 (checks)            |     – |     0 | low      |
| D23 | The clone fast path materializes hidden array elements                                                          | src/engine/mix/debug/clone.ts:39 (copied)                   |     – |     0 | low      |
| D24 | A throwing clone getter leaves its object graph in the global scratch array                                     | src/engine/mix/debug/clone.ts:12 (clone)                    |     – |     0 | medium   |
| D25 | A getter that reenters clone can break alias preservation                                                       | src/engine/mix/debug/clone.ts:12 (clone)                    |     – |     0 | low      |
| D26 | Copying a Node Buffer leaves the original bytes aliased                                                         | src/engine/mix/debug/clone.ts:80 (viewCopy)                 |     – |     0 | medium   |
| D27 | A DataView from another realm throws when copied                                                                | src/engine/mix/debug/clone.ts:78 (viewCopy)                 |     – |     0 | low      |
| D28 | Driver comparisons lose prior frames when output is reused in place                                             | src/engine/mix/debug/drivercheck.ts:127 (checkDriver)       |     – |     0 | medium   |
| D29 | The pause check accepts a one-time output change on entering pause                                              | src/engine/mix/debug/drivercheck.ts:156 (checkDriver)       |     2 |     1 | medium   |
| D30 | A non-restoring driver can escape the seek check before a later throw                                           | src/engine/mix/debug/drivercheck.ts:192 (checkDriver)       |     – |     0 | medium   |
| D31 | Driver construction can escape the diagnostic result during the optional-call check                             | src/engine/mix/debug/drivercheck.ts:260 (seeksAgain)        |     – |     0 | medium   |
| D32 | A short driver check misreports ordinary history warmup as a leak                                               | src/engine/mix/debug/drivercheck.ts:209 (checkDriver)       |     – |     0 | medium   |
| D33 | Driver seek checks assume that mix time always advances at host rate one                                        | src/engine/mix/debug/drivercheck.ts:77 (run)                |     – |     0 | medium   |
| D34 | The clone fallback can evaluate a stateful getter twice and change its result                                   | src/engine/mix/debug/clone.ts:15 (clone)                    |     1 |     1 | medium   |
| D35 | The taped-call check compares frame work on opposite sides of the call                                          | src/engine/mix/debug/drivercheck.ts:265 (seeksAgain)        |     – |     0 | medium   |
| D36 | Bigint output turns a comparison failure into a misleading throw diagnostic                                     | src/engine/mix/debug/drivercheck.ts:100 (show)              |     – |     0 | low      |
| D37 | An infinite frame count hangs the checker.                                                                      | src/engine/mix/debug/drivercheck.ts:120 (checkDriver)       |     – |     0 | medium   |
| D38 | The fast clone accepts proxies that native structured cloning rejects.                                          | src/engine/mix/debug/clone.ts:49 (copied)                   |     1 |     2 | medium   |
| D39 | The checker can seek outside the history it configured.                                                         | src/engine/mix/debug/drivercheck.ts:61 (run)                |     – |     0 | low      |
| D40 | The branch check can pass without switching to an old branch.                                                   | src/engine/mix/debug/drivercheck.ts:301 (seeksAgain)        |     – |     0 | low      |
| D41 | Falling back to structuredClone invokes previously read getters a second time                                   | src/engine/mix/debug/clone.ts:16 (clone)                    |     1 |     3 | medium   |
| D42 | Array cloning turns a slot deleted by a getter into an explicit undefined                                       | src/engine/mix/debug/clone.ts:79 (copied)                   |     – |     0 | low      |
| D43 | Array cloning can silently drop a property whose name looks numeric                                             | src/engine/mix/debug/clone.ts:74 (copied)                   |     – |     0 | low      |
| D44 | The fast path copies inherited enumerable properties                                                            | src/engine/mix/debug/clone.ts:89 (copied)                   |     – |     0 | low      |
| D45 | The fast path accepts proxies that structuredClone rejects                                                      | src/engine/mix/debug/clone.ts:84 (copied)                   |     1 |     2 | medium   |
| D46 | Cloning a subclassed view can leave fold copies sharing mutable bytes                                           | src/engine/mix/debug/clone.ts:123 (viewCopy)                |     – |     0 | medium   |
| D47 | A typed array's own slice method can defeat the fold copy                                                       | src/engine/mix/debug/clone.ts:121 (viewCopy)                |     – |     0 | low      |
| D48 | Delaying leaf copies lets later getters rewrite earlier values                                                  | src/engine/mix/debug/clone.ts:18 (clone)                    |     – |     0 | low      |
| D49 | The pause check misses a one-time emission after pausing                                                        | src/engine/mix/debug/drivercheck.ts:190 (checkDriver)       |     1 |     2 | medium   |
| D50 | Time-based seeks cannot revisit an earlier checked frame when the clock is flat                                 | src/engine/mix/debug/drivercheck.ts:85 (run.seek)           |     1 |     1 | medium   |
| D51 | Short scenes cannot put the call safely beyond the branch point                                                 | src/engine/mix/debug/drivercheck.ts:330 (seeksAgain)        |     – |     0 | medium   |
| D52 | The retention check flags bounded history at slow playback rates                                                | src/engine/mix/debug/drivercheck.ts:249 (checkDriver)       |     1 |     4 | medium   |
| D53 | The retention check can pass an unbounded per-frame log                                                         | src/engine/mix/debug/drivercheck.ts:254 (checkDriver)       |     5 |     1 | medium   |
| D54 | Different plain records can pass the output comparison                                                          | src/engine/mix/debug/drivercheck.ts:169 (checkDriver.first) |     – |     0 | medium   |
| D55 | Matching outputs containing NaN are reported as different                                                       | src/engine/mix/debug/drivercheck.ts:169 (checkDriver.first) |     – |     0 | medium   |
| D56 | Reused output aliases its own history if snapshotting fails                                                     | src/engine/mix/debug/drivercheck.ts:114 (snapshot)          |     – |     0 | medium   |
| D57 | The checker can throw while formatting a caught exception                                                       | src/engine/mix/debug/drivercheck.ts:130 (describe)          |     – |     0 | low      |
| D58 | Finished test mixes remain registered in the debugger                                                           | src/engine/mix/debug/drivercheck.ts:67 (run)                |     – |     0 | medium   |
| D59 | Transport parity compares runs with different history settings                                                  | src/engine/mix/debug/drivercheck.ts:175 (checkDriver)       |     – |     0 | medium   |
| D60 | Different sparse array lengths compare equal                                                                    | src/engine/mix/debug/drivercheck.ts:169 (checkDriver.first) |     – |     0 | low      |
| D61 | Equivalent cyclic output is reported as a throw                                                                 | src/engine/mix/debug/drivercheck.ts:169 (checkDriver.first) |     – |     0 | low      |
| D62 | Typed-array species can make the copy share mutable bytes with the patch.                                       | src/engine/mix/debug/clone.ts:121 (viewCopy)                |     – |     0 | low      |
| D63 | The rebase check rejects drivers that report correct per-frame output.                                          | src/engine/mix/debug/drivercheck.ts:213 (checkDriver)       |     – |     0 | medium   |
| D64 | The consecutive-seek check misses incorrect output before the next sync.                                        | src/engine/mix/debug/drivercheck.ts:293 (seeksAgain)        |     5 |     2 | medium   |
| D65 | The branch marker changes the output of drivers that consume score marks.                                       | src/engine/mix/debug/drivercheck.ts:332 (seeksAgain)        |     – |     0 | medium   |
| D66 | The shared scene receives mix options that the mix constructor rejects.                                         | src/engine/mix/debug/drivercheck.ts:67 (run)                |     – |     0 | high     |
| D67 | The rebase check skips the last logical frame of the straight run.                                              | src/engine/mix/debug/drivercheck.ts:210 (checkDriver)       |     5 |     1 | medium   |
| D68 | Retaining baseline snapshots of cumulative output uses quadratic memory.                                        | src/engine/mix/debug/drivercheck.ts:158 (checkDriver)       |     – |     0 | medium   |
| D69 | One large clone leaves peak scratch storage allocated indefinitely                                              | src/engine/mix/debug/clone.ts:19 (clone)                    |     1 |     3 | medium   |
| D70 | Cloning a view reads user properties on its backing buffer                                                      | src/engine/mix/debug/clone.ts:172 (clonedView)              |     1 |     3 | low      |
| D71 | The fallback pose copy breaks aliases between cloneable channels                                                | src/engine/mix/debug/frame.ts:36 (copyPose)                 |     1 |     3 | low      |
| D72 | Baseline compaction can replace a past array hole with an own undefined entry                                   | src/engine/mix/debug/outputs.ts:110 (extends_)              |     1 |     2 | low      |
| D73 | The fallback snapshot can overflow the stack on deeply nested plain data                                        | src/engine/mix/debug/outputs.ts:29 (plainCopy)              |     1 |     1 | low      |
| D74 | A short scene can skip the double-seek comparison entirely.                                                     | src/engine/mix/debug/drivercheck.ts:328 (seeksAgain)        |     2 |     1 | low      |
| D75 | Driver snapshots retain live shared memory, so later writes can change the bytes recorded for an earlier frame. | src/engine/mix/debug/outputs.ts:7 (snapshot)                |     2 |     1 | medium   |
| D76 | The fast clone copies a property after a getter makes it non-enumerable.                                        | src/engine/mix/debug/clone.ts:102 (copied)                  |     3 |     1 | low      |
| D77 | The pause check misses an extra entry emitted into a bounded output log.                                        | src/engine/mix/debug/drivercheck.ts:214 (checks)            |     3 |     3 | medium   |
| D78 | A pose clone freezes a length-tracking view when the clone meets its buffer first                               | src/engine/mix/debug/clone.ts:242 (clonedView)              |     4 |     4 | low      |
| D79 | Driver comparison misses changes to bare buffers and DataView output                                            | src/engine/mix/debug/drivercheck.ts:209 (checks)            |     4 |     3 | medium   |
| D80 | A watched pose's shared bytes can change after capture or between watchers                                      | src/engine/mix/debug/frame.ts:24 (copyPose)                 |     4 |     4 | medium   |
| D81 | Seek checks miss stale output at the frame actually scrubbed to                                                 | src/engine/mix/debug/drivercheck.ts:280 (checks)            |     4 |     1 | medium   |
| D82 | A documented plain-object fold rest can throw when the mix makes its working copy                               | src/engine/mix/debug/clone.ts:179 (copy)                    |     4 |     1 | medium   |
| D83 | Copying an error in a watched pose breaks aliases to its cause                                                  | src/engine/mix/debug/clone.ts:125 (copied)                  |     4 |    12 | medium   |
| D84 | A sampled object can keep live shared-memory bytes, so later writes change the recorded sample                  | src/engine/mix/debug/clone.ts:189 (copySample)              |     5 |     2 | medium   |
| D85 | Per-frame sliding-window output is misclassified as a cumulative log                                            | src/engine/mix/debug/outputs.ts:126 (hasRing)               |     5 |     2 | medium   |
| D86 | A growing log nested inside an output record still makes baseline memory quadratic                              | src/engine/mix/debug/outputs.ts:88 (Baseline.push)          |     5 |     2 | medium   |
| D87 | The driver checker never releases the Rapier worlds it creates                                                  | src/engine/mix/debug/drivercheck.ts:167 (checkDriver)       |     5 |     2 | high     |
| D88 | A watcher that has been stopped can still receive a queued frame                                                | src/engine/mix/debug/frame.ts:43 (FrameDelivery.send)       |     5 |     1 | low      |
| D89 | The fallback snapshot drops the bytes of an ordinary DataView                                                   | src/engine/mix/debug/outputs.ts:26 (plainCopy)              |     6 |     1 | medium   |
| D90 | copySample drops named properties on an array of scalar values                                                  | src/engine/mix/debug/clone.ts:187 (copySample)              |     6 |     1 | low      |
| D91 | Watched poses keep symbol-keyed plain-object fields that structuredClone drops                                  | src/engine/mix/debug/clone.ts:172 (properties)              |     7 |     1 | low      |
| D92 | A fold can mutate the patch through shared bytes inside a copied plain record                                   | src/engine/mix/debug/clone.ts:215 (copy)                    |     8 |     1 | medium   |
| D93 | Replacing the last watcher from its callback lets the same frame be recorded again                              | src/engine/mix/debug/frame.ts:46 (FrameDelivery.delivering) |     9 |     1 | low      |
| D94 | Watched pose types expose symbol-keyed fields that the snapshot removes                                         | src/engine/mix/debug/clone.ts:24 (clonePose)                |    11 |     5 | medium   |
| D95 | A detached view can erase the rest of a watched pose                                                            | src/engine/mix/debug/clone.ts:337 (clonedView)              |    11 |     2 | low      |
| D96 | A watcher can keep one sync draining queued frames forever, so the sync never returns                           | src/engine/mix/debug/frame.ts:63 (FrameDelivery.send)       |    13 |     1 | medium   |
| D97 | A class value nested in a live pose loses its methods when the mix copies it                                    | src/engine/mix/debug/clone.ts:230 (copy)                    |    14 |     1 | medium   |
| D98 | A projection at the current time can strip the methods from a patch result when it is copied as a sample        | src/engine/mix/debug/clone.ts:242 (copySample)              |    14 |     1 | medium   |
