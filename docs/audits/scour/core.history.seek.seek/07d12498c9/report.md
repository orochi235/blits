# core.history.seek.seek: saturation

Repeated blind reviews of the area `core.history.seek.seek` (4 files, 606 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.43, or 40 occasions have run.
Stopped: D22 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.26. `skulkr ledger report core.history.seek.seek` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   8 |        7 |   7 |   0 |          – |      – |        – | $0.32 |    $0.05 |     2.8 |
|   2 | codex  |        7 |   2 |        9 |   5 |   4 |       10.6 |    1.6 |    14.8% | $0.40 |    $0.08 |     2.9 |
|   3 | codex  |        5 |   1 |       10 |   5 |   2 |       14.2 |    4.2 |    19.8% | $0.30 |    $0.10 |     2.0 |
|   4 | codex  |        8 |   7 |       17 |  12 |   2 |       44.0 |   27.0 |    43.2% | $0.48 |    $0.09 |     2.7 |
|   5 | codex  |        5 |   1 |       18 |  10 |   5 |       26.0 |    8.0 |    27.6% | $0.47 |    $0.11 |     2.2 |
|   6 | codex  |        6 |   0 |       18 |   8 |   4 |       24.7 |    6.7 |    19.6% | $0.47 |    $0.14 |     2.5 |
|   7 | codex  |        9 |   9 |       27 |  17 |   4 |       58.0 |   31.0 |    36.7% | $0.42 |    $0.11 |     2.8 |
|   8 | codex  |        7 |   5 |       32 |  20 |   6 |       61.2 |   29.2 |    36.8% | $0.34 |    $0.10 |     2.1 |
|   9 | codex  |        5 |   2 |       34 |  21 |   5 |       73.2 |   39.2 |    36.0% | $0.36 |    $0.11 |     2.2 |
|  10 | codex  |        7 |   1 |       35 |  19 |   7 |       58.2 |   23.2 |    28.3% | $0.38 |    $0.11 |     2.7 |
|  11 | codex  |        5 |   1 |       36 |  19 |   7 |       59.4 |   23.4 |    26.4% | $0.36 |    $0.12 |     2.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       18 |       34.1 |   16.1 |    29.3% |       – |
| all sources | Chao2     |        11 |       36 |       11.0 |   23.4 |    26.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                | where                                              | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------|----------------------------------------------------|------:|------:|----------|
| D1  | Repeated owner seeks accumulate expired leap records while the transport is paused                    | src/engine/history/seek/leaps.ts:17 (leap)         |     1 |     3 | medium   |
| D2  | Seeking back to an earlier paused frame restores a subject snapshot from a later frame                | src/engine/history/seek/seek.ts:73 (restore)       |     1 |     3 | medium   |
| D3  | A seek back leaves events emitted by discarded frames in the drain queue                              | src/engine/history/seek/seek.ts:541 (back)         |     1 |     5 | medium   |
| D4  | A throwing frame move leaves a forward seek partially applied                                         | src/engine/history/seek/seek.ts:373 (seekTo)       |     1 |     1 | medium   |
| D5  | A failed seek after replaying a jump leaves extra host time for the next sync                         | src/engine/history/seek/seek.ts:359 (seekTo)       |     1 |     2 | medium   |
| D6  | Seeking an earlier frame at the same host time restores a later rate                                  | src/engine/history/seek/seek.ts:449 (backTo)       |     1 |     1 | medium   |
| D7  | Seeking the current frame in jump mode branches away from calls still ahead                           | src/engine/history/seek/seek.ts:343 (seekTo)       |     1 |     2 | medium   |
| D8  | Rewinding to the frame created by a rewind loses a pending owner leap                                 | src/engine/history/seek/leaps.ts:37 (leapBack)     |     1 |     3 | medium   |
| D9  | A frame seek can restore a rest decision from a later paused frame.                                   | src/engine/history/seek/seek.ts:93 (restore)       |     2 |     2 | medium   |
| D10 | A backward seek can carry a deferred rate write onto the restored frame.                              | src/engine/history/seek/seek.ts:270 (seek)         |     2 |     1 | medium   |
| D11 | A failed forward replay leaves the abandoned host frame as the replay watermark.                      | src/engine/history/seek/seek.ts:364 (seekTo)       |     3 |     1 | medium   |
| D12 | Repeated rewinds accumulate leap entries for discarded frames                                         | src/engine/history/seek/leaps.ts:52 (carryLeaps)   |     4 |     1 | medium   |
| D13 | A forward seek onto an owner seek loses the pending leap from its landing frame                       | src/engine/history/seek/seek.ts:369 (seekTo)       |     4 |     3 | medium   |
| D14 | A failed forward seek can permanently settle a handle promise                                         | src/engine/history/seek/seek.ts:370 (seekTo)       |     4 |     1 | medium   |
| D15 | A rewind can skip recorded calls when paused frames have expired                                      | src/engine/history/seek/seek.ts:435 (endOf)        |     4 |     1 | medium   |
| D16 | A failed forward seek can discard retained stagger answers                                            | src/engine/history/seek/seek.ts:369 (seekTo)       |     4 |     1 | medium   |
| D17 | A store-backed paused span keeps leap entries for frames that were never paged                        | src/engine/history/seek/leaps.ts:21 (leap)         |     4 |     3 | medium   |
| D18 | An interrupted backward seek leaves the transport on a partial frame                                  | src/engine/history/seek/seek.ts:393 (seekTo)       |     4 |     3 | medium   |
| D19 | A failed forward seek can permanently forget a voice that is still within the original history window | src/engine/history/seek/seek.ts:370 (seekTo)       |     5 |     2 | medium   |
| D20 | A seek reports a stale destination after a booking cancellation seeks again                           | src/engine/history/seek/entry.ts:132 (seekUntold)  |     7 |     1 | medium   |
| D21 | A booking cancellation that seeks again can reset a reverse drive to the superseded time              | src/engine/history/seek/seek.ts:475 (seekTo)       |     7 |     1 | medium   |
| D22 | A failed forward seek brings back a mix dropped before the attempt                                    | src/engine/history/seek/seek.ts:426 (seekTo)       |     7 |     5 | medium   |
| D23 | A failed seek discards the grid held over recorded playback                                           | src/engine/history/seek/seek.ts:353 (seekTo)       |     7 |     5 | medium   |
| D24 | Dropping a mix during booking cancellation can skip the next mix's cancellation                       | src/engine/history/seek/seek.ts:471 (seekTo)       |     7 |     1 | medium   |
| D25 | Rewinding before the first setting.keep call retains the later fade behavior                          | src/engine/history/seek/seek.ts:246 (restoreVoice) |     7 |     1 | medium   |
| D26 | Rewinding retains the longest stagger from subjects that have yet to be met                           | src/engine/history/seek/seek.ts:246 (restoreVoice) |     7 |     1 | medium   |
| D27 | A throwing reduce callback leaves the current frame missing after a backward seek                     | src/engine/history/seek/seek.ts:455 (seekTo)       |     7 |     1 | medium   |
| D28 | A follower's first input after a rewind is applied over time before the landing                       | src/engine/history/seek/seek.ts:116 (restore)      |     7 |     1 | medium   |
| D29 | A failed jump can stamp the next ordinary frame with a jump that never happened                       | src/engine/history/seek/seek.ts:415 (seekTo)       |     8 |     1 | medium   |
| D30 | A store failure during seek commit can strand later voices' completion promises                       | src/engine/history/seek/effects.ts:12 (finish)     |     8 |     3 | medium   |
| D31 | A seek that fails during deferred paging leaves clock rebasing unfinished                             | src/engine/history/seek/seek.ts:434 (seekTo)       |     8 |     2 | medium   |
| D32 | A gridded mix can forget an owner leap while its frame is still seekable                              | src/engine/history/seek/leaps.ts:27 (surviving)    |     8 |     3 | medium   |
| D33 | A deferred seek can mistake a recreated paged frame for the original                                  | src/engine/history/seek/entry.ts:102 (pin)         |     8 |     1 | low      |
| D34 | Preparing a paged frame by number leaves the hold's seek reach at the memory floor                    | src/engine/history/seek/entry.ts:60 (reachOf)      |     9 |     2 | medium   |
| D35 | A store cut error during a backward seek can leave the transport without its current history frame    | src/engine/history/seek/seek.ts:544 (backTo)       |     9 |     2 | medium   |
| D36 | Deferred seek paging runs patch packing outside the read guard                                        | src/engine/history/seek/seek.ts:434 (seekTo)       |    10 |     1 | medium   |
| D37 | A seek within a grid cell can start a child before the mix samples again                              | src/engine/history/seek/seek.ts:659 (back)         |    11 |     1 | medium   |
