# core.mix.debug.tap: saturation

Repeated blind reviews of the area `core.mix.debug.tap` (3 files, 784 lines) at the frozen commit
`a249d444e9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (13.3%). The next defect should cost about $0.15. `skulkr scour report core.mix.debug.tap` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       14 |  14 |       14 |  14 |   0 |          – |      – |        – | $0.26 |    $0.02 |     2.5 |
|   2 | codex  |       15 |   4 |       18 |   7 |  11 |       19.1 |    1.1 |     5.8% | $0.32 |    $0.03 |     3.0 |
|   3 | codex  |        9 |   3 |       21 |   9 |   7 |       24.9 |    3.9 |    13.3% | $0.27 |    $0.04 |     2.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       21 |       24.9 |    3.9 |    13.3% |       – |
| all sources | Chao2     |         3 |       21 |        3.0 |    3.9 |    13.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                    | where                                                      | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------|------------------------------------------------------------|------:|------:|----------|
| D1  | Suppressing a tape entry still overwrites the next recorded call's stamp                  | src/engine/mix/debug/hold.ts:92 (hold)                     |     1 |     3 | medium   |
| D2  | Watched pull can throw after writing a valid output column                                | src/engine/mix/debug/tap.ts:132 (tap)                      |     1 |     2 | medium   |
| D3  | Watched pull reads an accessor-backed output column twice                                 | src/engine/mix/debug/tap.ts:133 (tap)                      |     1 |     2 | medium   |
| D4  | Watched pull can report subjects that were never sampled                                  | src/engine/mix/debug/tap.ts:139 (tap)                      |     1 |     2 | medium   |
| D5  | A held step can overshoot when the tape replays a rate change                             | src/engine/mix/debug/hold.ts:132 (stepBy)                  |     1 |     3 | medium   |
| D6  | A hold can silently discard a rate change requested before it was taken                   | src/engine/mix/debug/hold.ts:54 (later)                    |     1 |     2 | medium   |
| D7  | Invalid negative rates are deferred until free                                            | src/engine/mix/debug/hold.ts:103 (hold)                    |     1 |     3 | medium   |
| D8  | A frame seek beyond memory can be queued before its data is prepared                      | src/engine/mix/debug/hold.ts:79 (pin)                      |     1 |     2 | medium   |
| D9  | A watcher can free a hold and the old step still moves the clock                          | src/engine/mix/debug/hold.ts:193 (step)                    |     1 |     2 | medium   |
| D10 | A paused hold can lose its synthetic clock with finite timestamps                         | src/engine/mix/debug/hold.ts:145 (hold)                    |     1 |     1 | low      |
| D11 | A dropped mix's watched frame is stranded at the next transport sync                      | src/engine/mix/debug/tap.ts:59 (flushEach)                 |     1 |     3 | medium   |
| D12 | Shared registry changes can arrive out of order across copies                             | src/engine/mix/debug/watch.ts:83 (tell)                    |     1 |     3 | medium   |
| D13 | A paused hold grows frame history without bound while the host keeps syncing              | src/engine/mix/debug/hold.ts:147 (hold)                    |     1 |     2 | medium   |
| D14 | Dropping one held mix in its wake callback skips the next mix's wake                      | src/engine/mix/debug/hold.ts:176 (hold)                    |     1 |     1 | medium   |
| D15 | A reentrant watcher read can cause the same frame to be delivered on two successive syncs | src/engine/mix/debug/tap.ts:263 (flush)                    |     2 |     1 | medium   |
| D16 | A live Mix.call callback can change the clock during a hold                               | src/engine/mix/debug/hold.ts:57 (later)                    |     2 |     1 | medium   |
| D17 | A probe can be attributed to a frame that began after the probe sampled                   | src/engine/mix/debug/tap.ts:121 (tap)                      |     2 |     1 | medium   |
| D18 | A hold cannot step a mix whose host has paused it at rate zero                            | src/engine/mix/debug/hold.ts:133 (stepBy)                  |     2 |     1 | medium   |
| D19 | Watched frames report the hold's synthetic timestamp as the host timestamp                | src/engine/mix/debug/tap.ts:250 (readyFrame)               |     3 |     1 | medium   |
| D20 | A dropped entry's reach moves past its last readable time                                 | src/engine/mix/debug/watch.ts:143 (register, reach getter) |     3 |     1 | low      |
| D21 | The registry forgets unwatched probes made before the first sync                          | src/engine/mix/debug/watch.ts:166 (register, knows)        |     3 |     1 | low      |
