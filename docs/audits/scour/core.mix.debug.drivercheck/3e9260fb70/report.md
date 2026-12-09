# core.mix.debug.drivercheck: saturation

Repeated blind reviews of the area `core.mix.debug.drivercheck` (2 files, 634 lines) at the frozen commit
`3e9260fb70`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (19.2%). The next defect should cost about $0.14. `skulkr scour report core.mix.debug.drivercheck` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.43 |    $0.04 |     2.5 |
|   2 | codex  |       10 |   7 |       17 |  11 |   6 |       22.0 |    5.0 |    22.9% | $0.40 |    $0.05 |     2.3 |
|   3 | codex  |        8 |   2 |       19 |  11 |   4 |       29.1 |   10.1 |    26.0% | $0.39 |    $0.06 |     1.8 |
|   4 | codex  |        8 |   2 |       21 |  11 |   4 |       32.3 |   11.3 |    22.7% | $0.31 |    $0.07 |     1.9 |
|   5 | codex  |        9 |   3 |       24 |  13 |   2 |       57.8 |   33.8 |    24.1% | $0.42 |    $0.08 |     2.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         8 |       38 |       55.7 |   17.7 |    19.2% |       – |
| all sources | Chao2     |         8 |       38 |        5.0 |   17.7 |    19.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                | where                                                       | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------|------:|------:|----------|
| D1  | A log with only an initial entry can emit once while paused and pass                                                  | src/engine/mix/debug/drivercheck.ts:214 (checks)            |     1 |     4 | medium   |
| D2  | The size check can miss a cache that leaks one item per frame                                                         | src/engine/mix/debug/drivercheck.ts:289 (checks)            |     1 |     2 | medium   |
| D3  | Driver comparisons accept renamed undefined-valued output fields                                                      | src/engine/mix/debug/drivercheck.ts:190 (checks)            |     – |     0 | medium   |
| D4  | Driver comparisons reject matching NaN output                                                                         | src/engine/mix/debug/drivercheck.ts:190 (checks)            |     – |     0 | medium   |
| D5  | Branch replay can select a future that predates the check                                                             | src/engine/mix/debug/drivercheck.ts:380 (seeksAgain)        |     – |     0 | medium   |
| D6  | Snapshot fallback drops enumerable fields from reactive arrays                                                        | src/engine/mix/debug/outputs.ts:22 (plainCopy)              |     – |     0 | medium   |
| D7  | Baseline array compression drops enumerable fields                                                                    | src/engine/mix/debug/outputs.ts:96 (Baseline.at)            |     – |     0 | medium   |
| D8  | Sampling output during the size check can swamp the leak measurement.                                                 | src/engine/mix/debug/drivercheck.ts:287 (checks)            |     – |     0 | medium   |
| D9  | A number-only forward seek can advance past the requested frame when the clock is held.                               | src/engine/mix/debug/drivercheck.ts:96 (run.seek)           |     – |     0 | medium   |
| D10 | Snapshot fallback fills sparse-array holes with own undefined entries.                                                | src/engine/mix/debug/outputs.ts:19 (plainCopy)              |     – |     0 | medium   |
| D11 | The pause check misses new events emitted by cumulative outputs nested inside objects.                                | src/engine/mix/debug/drivercheck.ts:214 (checks)            |     1 |     1 | medium   |
| D12 | Scene accessors that use private state throw when the checker reads them.                                             | src/engine/mix/debug/drivercheck.ts:130 (checkDriver)       |     – |     0 | medium   |
| D13 | The size check flags a bounded history buffer at a supported slow rate.                                               | src/engine/mix/debug/drivercheck.ts:282 (checks)            |     1 |     5 | medium   |
| D14 | Driver checks can hang on an accepted frame count.                                                                    | src/engine/mix/debug/drivercheck.ts:155 (checks)            |     – |     0 | low      |
| D15 | Driver comparisons report matching cyclic plain outputs as throws.                                                    | src/engine/mix/debug/drivercheck.ts:190 (checks)            |     – |     0 | low      |
| D16 | Driver comparisons lose prior frames when output is reused in place                                                   | src/engine/mix/debug/drivercheck.ts:127 (checkDriver)       |     – |     0 | medium   |
| D17 | The pause check accepts a one-time output change on entering pause                                                    | src/engine/mix/debug/drivercheck.ts:156 (checkDriver)       |     – |     0 | medium   |
| D18 | A non-restoring driver can escape the seek check before a later throw                                                 | src/engine/mix/debug/drivercheck.ts:192 (checkDriver)       |     – |     0 | medium   |
| D19 | Driver construction can escape the diagnostic result during the optional-call check                                   | src/engine/mix/debug/drivercheck.ts:260 (seeksAgain)        |     – |     0 | medium   |
| D20 | A short driver check misreports ordinary history warmup as a leak                                                     | src/engine/mix/debug/drivercheck.ts:209 (checkDriver)       |     – |     0 | medium   |
| D21 | Driver seek checks assume that mix time always advances at host rate one                                              | src/engine/mix/debug/drivercheck.ts:77 (run)                |     – |     0 | medium   |
| D22 | The taped-call check compares frame work on opposite sides of the call                                                | src/engine/mix/debug/drivercheck.ts:265 (seeksAgain)        |     – |     0 | medium   |
| D23 | Bigint output turns a comparison failure into a misleading throw diagnostic                                           | src/engine/mix/debug/drivercheck.ts:100 (show)              |     – |     0 | low      |
| D24 | An infinite frame count hangs the checker.                                                                            | src/engine/mix/debug/drivercheck.ts:120 (checkDriver)       |     – |     0 | medium   |
| D25 | The checker can seek outside the history it configured.                                                               | src/engine/mix/debug/drivercheck.ts:61 (run)                |     – |     0 | low      |
| D26 | The branch check can pass without switching to an old branch.                                                         | src/engine/mix/debug/drivercheck.ts:301 (seeksAgain)        |     – |     0 | low      |
| D27 | The pause check misses a one-time emission after pausing                                                              | src/engine/mix/debug/drivercheck.ts:190 (checkDriver)       |     – |     0 | medium   |
| D28 | Time-based seeks cannot revisit an earlier checked frame when the clock is flat                                       | src/engine/mix/debug/drivercheck.ts:85 (run.seek)           |     – |     0 | medium   |
| D29 | Short scenes cannot put the call safely beyond the branch point                                                       | src/engine/mix/debug/drivercheck.ts:330 (seeksAgain)        |     – |     0 | medium   |
| D30 | The retention check flags bounded history at slow playback rates                                                      | src/engine/mix/debug/drivercheck.ts:249 (checkDriver)       |     2 |     2 | medium   |
| D31 | The retention check can pass an unbounded per-frame log                                                               | src/engine/mix/debug/drivercheck.ts:254 (checkDriver)       |     2 |     1 | medium   |
| D32 | Different plain records can pass the output comparison                                                                | src/engine/mix/debug/drivercheck.ts:169 (checkDriver.first) |     – |     0 | medium   |
| D33 | Matching outputs containing NaN are reported as different                                                             | src/engine/mix/debug/drivercheck.ts:169 (checkDriver.first) |     – |     0 | medium   |
| D34 | Reused output aliases its own history if snapshotting fails                                                           | src/engine/mix/debug/drivercheck.ts:114 (snapshot)          |     – |     0 | medium   |
| D35 | The checker can throw while formatting a caught exception                                                             | src/engine/mix/debug/drivercheck.ts:130 (describe)          |     – |     0 | low      |
| D36 | Finished test mixes remain registered in the debugger                                                                 | src/engine/mix/debug/drivercheck.ts:67 (run)                |     – |     0 | medium   |
| D37 | Transport parity compares runs with different history settings                                                        | src/engine/mix/debug/drivercheck.ts:175 (checkDriver)       |     – |     0 | medium   |
| D38 | Different sparse array lengths compare equal                                                                          | src/engine/mix/debug/drivercheck.ts:169 (checkDriver.first) |     – |     0 | low      |
| D39 | Equivalent cyclic output is reported as a throw                                                                       | src/engine/mix/debug/drivercheck.ts:169 (checkDriver.first) |     – |     0 | low      |
| D40 | The rebase check rejects drivers that report correct per-frame output.                                                | src/engine/mix/debug/drivercheck.ts:213 (checkDriver)       |     – |     0 | medium   |
| D41 | The consecutive-seek check misses incorrect output before the next sync.                                              | src/engine/mix/debug/drivercheck.ts:293 (seeksAgain)        |     1 |     4 | medium   |
| D42 | The branch marker changes the output of drivers that consume score marks.                                             | src/engine/mix/debug/drivercheck.ts:332 (seeksAgain)        |     – |     0 | medium   |
| D43 | The shared scene receives mix options that the mix constructor rejects.                                               | src/engine/mix/debug/drivercheck.ts:67 (run)                |     – |     0 | high     |
| D44 | The rebase check skips the last logical frame of the straight run.                                                    | src/engine/mix/debug/drivercheck.ts:210 (checkDriver)       |     – |     0 | low      |
| D45 | Retaining baseline snapshots of cumulative output uses quadratic memory.                                              | src/engine/mix/debug/drivercheck.ts:158 (checkDriver)       |     – |     0 | medium   |
| D46 | Baseline compaction can replace a past array hole with an own undefined entry                                         | src/engine/mix/debug/outputs.ts:110 (extends_)              |     – |     0 | low      |
| D47 | The fallback snapshot can overflow the stack on deeply nested plain data                                              | src/engine/mix/debug/outputs.ts:29 (plainCopy)              |     – |     0 | low      |
| D48 | A short scene can skip the double-seek comparison entirely.                                                           | src/engine/mix/debug/drivercheck.ts:328 (seeksAgain)        |     – |     0 | low      |
| D49 | Driver snapshots retain live shared memory, so later writes can change the bytes recorded for an earlier frame.       | src/engine/mix/debug/outputs.ts:7 (snapshot)                |     – |     0 | medium   |
| D50 | The pause check misses an extra entry emitted into a bounded output log.                                              | src/engine/mix/debug/drivercheck.ts:214 (checks)            |     4 |     1 | medium   |
| D51 | Driver comparison misses changes to bare buffers and DataView output                                                  | src/engine/mix/debug/drivercheck.ts:209 (checks)            |     2 |     4 | medium   |
| D52 | Seek checks miss stale output at the frame actually scrubbed to                                                       | src/engine/mix/debug/drivercheck.ts:280 (checks)            |     – |     0 | medium   |
| D53 | Per-frame sliding-window output is misclassified as a cumulative log                                                  | src/engine/mix/debug/outputs.ts:126 (hasRing)               |     2 |     3 | medium   |
| D54 | A growing log nested inside an output record still makes baseline memory quadratic                                    | src/engine/mix/debug/outputs.ts:88 (Baseline.push)          |     1 |     4 | medium   |
| D55 | The driver checker never releases the Rapier worlds it creates                                                        | src/engine/mix/debug/drivercheck.ts:167 (checkDriver)       |     1 |     3 | high     |
| D56 | The fallback snapshot drops the bytes of an ordinary DataView                                                         | src/engine/mix/debug/outputs.ts:26 (plainCopy)              |     5 |     1 | medium   |
| D57 | Rolling-log detection rejects a correct driver that writes per-frame entries ahead of the current frame               | src/engine/mix/debug/outputs.ts:150 (rolling)               |     1 |     3 | medium   |
| D58 | Shared-transport parity can pass without actually testing more than one member on the transport                       | src/engine/mix/debug/drivercheck.ts:71 (run)                |     1 |     1 | medium   |
| D59 | The size check builds a short-history scene even when the size option is absent                                       | src/engine/mix/debug/drivercheck.ts:303 (checks)            |     1 |     1 | low      |
| D60 | A forward seek into a paused tail can leave the two-seek check with no comparisons                                    | src/engine/mix/debug/drivercheck.ts:355 (seeksAgain)        |     2 |     1 | medium   |
| D61 | The rebase check skips an extra emission that happens only on the first sync                                          | src/engine/mix/debug/drivercheck.ts:263 (checks)            |     2 |     1 | low      |
| D62 | A mismatch between an unavailable number and null prints as two identical values                                      | src/engine/mix/debug/outputs.ts:55 (show)                   |     2 |     1 | low      |
| D63 | An unbounded log that grows once per second, not once per frame, passes the default size check                        | src/engine/mix/debug/drivercheck.ts:315 (checks)            |     3 |     3 | medium   |
| D64 | When a driver factory throws, its mix stays listed in the debugger                                                    | src/engine/mix/debug/drivercheck.ts:156 (checkDriver)       |     3 |     1 | low      |
| D65 | Clearing a cumulative log makes the baseline expand every earlier frame into its own separate array copy              | src/engine/mix/debug/outputs.ts:88 (Baseline.push)          |     4 |     1 | medium   |
| D66 | A cumulative log that wraps around stops compressing, so the baseline keeps a full copy for every frame               | src/engine/mix/debug/outputs.ts:83 (Baseline.push)          |     5 |     1 | medium   |
| D67 | The call check sets its history size from a playback run that omits the call, so the run with the call can outgrow it | src/engine/mix/debug/drivercheck.ts:370 (seeksAgain)        |     5 |     1 | medium   |
