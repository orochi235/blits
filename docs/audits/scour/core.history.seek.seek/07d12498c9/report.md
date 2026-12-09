# core.history.seek.seek: saturation

Repeated blind reviews of the area `core.history.seek.seek` (2 files, 606 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (17.1%). The next defect should cost about $0.27. `skulkr scour report core.history.seek.seek` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   8 |        8 |   8 |   0 |          – |      – |        – | $0.32 |    $0.04 |     2.8 |
|   2 | codex  |        7 |   2 |       10 |   5 |   5 |       11.3 |    1.3 |    11.1% | $0.40 |    $0.07 |     2.9 |
|   3 | codex  |        5 |   1 |       11 |   5 |   3 |       13.8 |    2.8 |    15.6% | $0.30 |    $0.09 |     2.0 |
|   4 | codex  |        8 |   7 |       18 |  12 |   2 |       45.0 |   27.0 |    38.6% | $0.48 |    $0.08 |     2.7 |
|   5 | codex  |        5 |   1 |       19 |  10 |   5 |       27.0 |    8.0 |    24.2% | $0.47 |    $0.10 |     2.2 |
|   6 | codex  |        6 |   0 |       19 |   8 |   4 |       25.7 |    6.7 |    17.1% | $0.47 |    $0.13 |     2.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       10 |       13.3 |    3.3 |    21.9% |       – |
| all sources | Chao2     |         6 |       19 |        6.0 |    6.7 |    17.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                | where                                            | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------|--------------------------------------------------|------:|------:|----------|
| D1  | Repeated owner seeks accumulate expired leap records while the transport is paused                    | src/engine/history/seek/leaps.ts:17 (leap)       |     1 |     3 | medium   |
| D2  | Seeking back to an earlier paused frame restores a subject snapshot from a later frame                | src/engine/history/seek/seek.ts:73 (restore)     |     1 |     3 | medium   |
| D3  | A seek back leaves events emitted by discarded frames in the drain queue                              | src/engine/history/seek/seek.ts:541 (back)       |     1 |     5 | medium   |
| D4  | A throwing frame move leaves a forward seek partially applied                                         | src/engine/history/seek/seek.ts:373 (seekTo)     |     1 |     1 | medium   |
| D5  | A failed seek after replaying a jump leaves extra host time for the next sync                         | src/engine/history/seek/seek.ts:359 (seekTo)     |     1 |     2 | medium   |
| D6  | Seeking an earlier frame at the same host time restores a later rate                                  | src/engine/history/seek/seek.ts:449 (backTo)     |     1 |     1 | medium   |
| D7  | Seeking the current frame in jump mode branches away from calls still ahead                           | src/engine/history/seek/seek.ts:343 (seekTo)     |     1 |     2 | medium   |
| D8  | Rewinding to the frame created by a rewind loses a pending owner leap                                 | src/engine/history/seek/leaps.ts:37 (leapBack)   |     1 |     3 | medium   |
| D9  | A frame seek can restore a rest decision from a later paused frame.                                   | src/engine/history/seek/seek.ts:93 (restore)     |     2 |     2 | medium   |
| D10 | A backward seek can carry a deferred rate write onto the restored frame.                              | src/engine/history/seek/seek.ts:270 (seek)       |     2 |     1 | medium   |
| D11 | A failed forward replay leaves the abandoned host frame as the replay watermark.                      | src/engine/history/seek/seek.ts:364 (seekTo)     |     3 |     1 | medium   |
| D12 | Repeated rewinds accumulate leap entries for discarded frames                                         | src/engine/history/seek/leaps.ts:52 (carryLeaps) |     4 |     1 | medium   |
| D13 | A forward seek onto an owner seek loses the pending leap from its landing frame                       | src/engine/history/seek/seek.ts:369 (seekTo)     |     4 |     3 | medium   |
| D14 | A failed forward seek can permanently settle a handle promise                                         | src/engine/history/seek/seek.ts:370 (seekTo)     |     4 |     1 | medium   |
| D15 | A rewind can skip recorded calls when paused frames have expired                                      | src/engine/history/seek/seek.ts:435 (endOf)      |     4 |     1 | medium   |
| D16 | A failed forward seek can discard retained stagger answers                                            | src/engine/history/seek/seek.ts:369 (seekTo)     |     4 |     1 | medium   |
| D17 | A store-backed paused span keeps leap entries for frames that were never paged                        | src/engine/history/seek/leaps.ts:21 (leap)       |     4 |     3 | medium   |
| D18 | An interrupted backward seek leaves the transport on a partial frame                                  | src/engine/history/seek/seek.ts:393 (seekTo)     |     4 |     3 | medium   |
| D19 | A failed forward seek can permanently forget a voice that is still within the original history window | src/engine/history/seek/seek.ts:370 (seekTo)     |     5 |     2 | medium   |
