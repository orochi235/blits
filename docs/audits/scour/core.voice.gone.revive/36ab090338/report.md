# core.voice.gone.revive: saturation

Repeated blind reviews of the area `core.voice.gone.revive` (2 files, 706 lines) at the frozen commit
`36ab090338`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (18.8%). The next defect should cost about $0.28. `skulkr scour report core.voice.gone.revive` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.39 |    $0.08 |     2.6 |
|   2 | codex  |        5 |   4 |        9 |   8 |   1 |       16.0 |    7.0 |    64.0% | $0.32 |    $0.08 |     2.8 |
|   3 | codex  |        7 |   3 |       12 |   7 |   4 |       16.1 |    4.1 |    24.7% | $0.34 |    $0.09 |     2.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       16 |       20.1 |    4.1 |    18.8% |       – |
| all sources | Chao2     |         6 |       16 |        3.0 |    4.1 |    18.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                               | where                                                                                              | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Paging a voice loses released motion runs still needed for rewind                                    | src/engine/voice/gone/revive.ts:132 (packVoice)                                                    |     – |     0 | high     |
| D2  | Paging loses changes queued for subjects that have never been probed                                 | src/engine/voice/gone/revive.ts:137 (packVoice)                                                    |     – |     0 | medium   |
| D3  | Paged voices lose the frame time at which a backdated departure was decided                          | src/engine/voice/gone/revive.ts:121 (pageVoice)                                                    |     – |     0 | medium   |
| D4  | Repeated paging accumulates finalizer registrations on a retained handle                             | src/engine/voice/gone/revive.ts:82 (Outs.add)                                                      |     – |     0 | medium   |
| D5  | Paging overwrites stretches when their change frames interleave                                      | src/engine/voice/gone/lives.ts:240 (prune)                                                         |     3 |     1 | medium   |
| D6  | Restoring stretches collapses distinct changes made in one frame at one voice time                   | src/engine/voice/gone/lives.ts:27 (same)                                                           |     – |     0 | medium   |
| D7  | Paging two releases of one subject in a frame loses its first life                                   | src/engine/voice/gone/lives.ts:66 (release)                                                        |     – |     0 | medium   |
| D8  | Pruning at the inclusive history edge loses the pose read before a late change                       | src/engine/voice/gone/lives.ts:207 (outlived)                                                      |     – |     0 | medium   |
| D9  | Released motion history treats signed zeros as different subject IDs                                 | src/engine/voice/gone/lives.ts:150 (runThen)                                                       |     – |     0 | low      |
| D10 | Paging a retired voice loses step-send counts still held in memory                                   | src/engine/voice/gone/revive.ts:139 (packVoice)                                                    |     – |     0 | medium   |
| D11 | A revived voice uses retirement-time band state for earlier frames                                   | src/engine/voice/gone/revive.ts:139 (packVoice)                                                    |     – |     0 | medium   |
| D12 | A live motion patch retains expired released runs until another known subject is dropped             | src/engine/voice/gone/lives.ts:63 (release)                                                        |     – |     0 | medium   |
| D13 | Paged stretches can be restored into the life before a same-frame drop                               | src/engine/voice/gone/lives.ts:209 (restretch)                                                     |     – |     0 | medium   |
| D14 | Release history grows without advancing mix time during a pause                                      | src/engine/voice/gone/lives.ts:68 (release)                                                        |     – |     0 | medium   |
| D15 | Paging a retired voice can remove release history from a patch that still plays                      | src/engine/voice/gone/revive.ts:129 (pageVoice)                                                    |     – |     0 | medium   |
| D16 | The missing paged voice check skips an earlier paused frame at the retirement timestamp              | src/engine/voice/gone/revive.ts:106 (Outs.missing)                                                 |     – |     0 | medium   |
| D17 | A revived pending voice loses live updates to its start anchor                                       | src/engine/voice/gone/revive.ts:248 (reviveVoice)                                                  |     – |     0 | medium   |
| D18 | A revived voice asks for stagger answers it already gave                                             | src/engine/voice/gone/revive.ts:162 (packVoice)                                                    |     – |     0 | medium   |
| D19 | Motion stretches accumulate while a history-backed mix is paused.                                    | src/engine/voice/gone/lives.ts:277 (outlived)                                                      |     3 |     1 | medium   |
| D20 | The stretch paging cache keeps otherwise forgotten object subjects alive.                            | src/engine/voice/gone/lives.ts:341 (prune)                                                         |     1 |     2 | medium   |
| D21 | Paging an earlier voice can save a later voice's motion run in its place.                            | src/engine/voice/gone/revive.ts:179 (packVoice)                                                    |     – |     0 | medium   |
| D22 | Recueing a motion patch can file an earlier voice's released runs under the new voice.               | src/engine/voice/gone/lives.ts:123 (pageReleased)                                                  |     – |     0 | medium   |
| D23 | Paging a revived motion voice again can omit the release history of a subject dropped after revival. | src/engine/voice/gone/revive.ts:137 (pageVoice), src/engine/voice/gone/revive.ts:253 (reviveVoice) |     3 |     1 | medium   |
| D24 | Revived voices lose their explicit spatial bounds.                                                   | src/engine/voice/gone/revive.ts:266 (reviveVoice)                                                  |     1 |     2 | medium   |
| D25 | After out-of-order retargets, stretch paging can omit the stretch active at a historical read.       | src/engine/voice/gone/lives.ts:290 (byFrame)                                                       |     1 |     1 | medium   |
| D26 | Revived motion patches lose their channel's geometry.                                                | src/engine/voice/gone/revive.ts:265 (reviveVoice)                                                  |     1 |     2 | medium   |
| D27 | Whole-voice paging drops the remaining send log of a departed subject.                               | src/engine/voice/gone/revive.ts:163 (pageSends)                                                    |     1 |     3 | medium   |
| D28 | A restored motion throws when committing a change from an immutable store record.                    | src/engine/voice/gone/lives.ts:186 (unpack)                                                        |     2 |     1 | medium   |
| D29 | Revival can split a motion patch that two voices originally shared.                                  | src/engine/voice/gone/revive.ts:264 (reviveVoice)                                                  |     2 |     1 | medium   |
| D30 | A revived voice that stays done can no longer archive new subject releases.                          | src/engine/voice/gone/revive.ts:315 (reviveVoice)                                                  |     2 |     2 | medium   |
| D31 | Seeking into a revived voice throws when its archived control log is immutable.                      | src/engine/voice/gone/revive.ts:299 (reviveVoice)                                                  |     2 |     1 | medium   |
