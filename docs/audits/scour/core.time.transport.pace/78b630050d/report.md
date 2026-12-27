# core.time.transport.pace: saturation

Repeated blind reviews of the area `core.time.transport.pace` (4 files, 469 lines) at the frozen commit
`78b630050d`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.40, or 40 occasions have run.
Stopped: D54 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.39. `skulkr ledger report core.time.transport.pace` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.46 |    $0.11 |     5.5 |
|   2 | codex  |        4 |   1 |        5 |   2 |   3 |        5.3 |    0.3 |     6.3% | $0.47 |    $0.19 |     4.5 |
|   3 | codex  |        3 |   1 |        6 |   2 |   3 |        6.4 |    0.4 |     7.3% | $0.44 |    $0.23 |     3.8 |
|   4 | codex  |        5 |   5 |       11 |   7 |   3 |       17.1 |    6.1 |    34.0% | $0.44 |    $0.16 |     2.5 |
|   5 | codex  |        8 |   6 |       17 |  11 |   5 |       26.7 |    9.7 |    37.3% | $0.52 |    $0.14 |     3.2 |
|   6 | codex  |        9 |   2 |       19 |   8 |   8 |       22.3 |    3.3 |    17.3% | $0.61 |    $0.15 |     3.8 |
|   7 | codex  |        7 |   2 |       21 |   8 |   8 |       24.4 |    3.4 |    15.0% | $0.58 |    $0.17 |     3.9 |
|   8 | codex  |        6 |   0 |       21 |   7 |   5 |       25.3 |    4.3 |    12.6% | $0.51 |    $0.19 |     5.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       15 |       20.0 |    5.0 |    11.9% |       – |
| all sources | Chao2     |        11 |       37 |        8.0 |   11.4 |    18.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                 | where                                                    | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------|------:|------:|----------|
| D1  | A canceled clock edit can still reanchor a voice at the next wake                                                      | src/engine/time/transport/doze.ts:74 (wakeVoice)         |     – |     0 | medium   |
| D2  | A sync can skip the history floor when a reverse ramp turns between frames                                             | src/engine/time/transport/drive.ts:38 (driven)           |     – |     0 | medium   |
| D3  | A seek listener can leave the drive anchored to a time before its own seek                                             | src/engine/time/transport/drive.ts:45 (driven)           |     – |     0 | medium   |
| D4  | drivenWhen predicts a future arrival time that the drive would never reach because it stops at the history floor first | src/engine/time/transport/drive.ts:118 (drivenWhen)      |     – |     0 | medium   |
| D5  | A reverse rate write can skip waking another mix on the same transport                                                 | src/engine/time/transport/drive.ts:90 (steer)            |     – |     0 | medium   |
| D6  | Reverse playback stops at the memory boundary even after older history has been prepared                               | src/engine/time/transport/drive.ts:108 (driveFloor)      |     – |     0 | medium   |
| D7  | A drive held at rate zero never reaches a pending voice's host start                                                   | src/engine/time/transport/drive.ts:49 (driven)           |     – |     0 | medium   |
| D8  | Replaying multiple rate writes from one sleep moves the voice to the wrong elapsed time.                               | src/engine/time/transport/doze.ts:36 (doze)              |     – |     0 | medium   |
| D9  | A sleeping motion edit can replay in the opposite order from live playback                                             | src/engine/time/transport/doze.ts:109 (wakeMotions)      |     – |     0 | medium   |
| D10 | Waking a sleeping voice rewrites the pose of a frame already read.                                                     | src/engine/time/transport/doze.ts:81 (wakeVoice)         |     – |     0 | medium   |
| D11 | Resuming a paused clock rewrites retained announcements from the pause                                                 | src/engine/time/transport/pace.ts:198 (Pace.firstKept)   |     1 |     2 | medium   |
| D12 | A bare transport can answer an old timestamp for a time ahead of its reverse clock                                     | src/engine/time/transport/pace.ts:96 (Pace.timeOf)       |     1 |     3 | medium   |
| D13 | An unseen staggered subject can wait an extra stagger interval after a sleeping retarget                               | src/engine/time/transport/doze.ts:107 (wakeMotions)      |     1 |     2 | medium   |
| D14 | A sleeping child clock write takes effect too early when its owner rewinds                                             | src/engine/time/transport/doze.ts:67 (wakeVoice)         |     1 |     2 | medium   |
| D15 | The pace log grows indefinitely while a paused transport is repeatedly rebased.                                        | src/engine/time/transport/pace.ts:178 (Pace.hold)        |     2 |     1 | medium   |
| D16 | A zero-rate drive strands future tape calls recorded at the current mix time.                                          | src/engine/time/transport/drive.ts:62 (driven)           |     3 |     1 | medium   |
| D17 | A rate change without history rewrites the timestamps of earlier marks                                                 | src/engine/time/transport/pace.ts:154 (Pace.change)      |     – |     0 | medium   |
| D18 | A held interval reads as advancing and then jumping back                                                               | src/engine/time/transport/pace.ts:162 (Pace.hold)        |     – |     0 | low      |
| D19 | A bare transport maps a time to the wrong host time when its clock descends                                            | src/engine/time/transport/pace.ts:95 (Pace.timeOf)       |     – |     0 | medium   |
| D20 | Waking can retime a motion call that a seek already took back                                                          | src/engine/time/transport/doze.ts:96 (wakeMotions)       |     – |     0 | medium   |
| D21 | Reading ahead writes a subject's deferred fade into the live voice                                                     | src/engine/time/transport/doze.ts:61 (wakeVoice)         |     – |     0 | medium   |
| D22 | Waking an already sampled retarget can reverse its order relative to an explicit change.                               | src/engine/time/transport/doze.ts:96 (wakeMotions)       |     – |     0 | medium   |
| D23 | The first retained tape call loses its frame after pruning                                                             | src/engine/time/transport/stamps.ts:58 (Stamps.of)       |     – |     0 | high     |
| D24 | Calls in consecutive sync frames overwrite each other's stamp at a repeated host time                                  | src/engine/time/transport/stamps.ts:53 (Stamps.mint)     |     – |     0 | medium   |
| D25 | Tape pruning can discard a call at the next representable host timestamp                                               | src/engine/time/transport/stamps.ts:8 (above)            |     – |     0 | low      |
| D26 | A fixed held step rounds away at large finite host timestamps.                                                         | src/engine/time/transport/stamps.ts:5 (HELD)             |     – |     0 | low      |
| D27 | A late call overwrites the replay phase of earlier calls in the same frame.                                            | src/engine/time/transport/stamps.ts:89 (Stamps.mint)     |     – |     0 | medium   |
| D28 | A held jump that crosses a host-time power of two replays from the wrong origin.                                       | src/engine/time/transport/stamps.ts:12 (held)            |     – |     0 | low      |
| D29 | A new branch overwrites the first call's frame metadata on a saved branch.                                             | src/engine/time/transport/stamps.ts:95 (Stamps.put)      |     – |     0 | medium   |
| D30 | Pruning can give the surviving branch a discarded branch's stamp.                                                      | src/engine/time/transport/stamps.ts:110 (Stamps.prune)   |     – |     0 | medium   |
| D31 | Stamp metadata persists after the bounded tape evicts the corresponding entries.                                       | src/engine/time/transport/stamps.ts:66 (Stamps.made)     |     – |     0 | medium   |
| D32 | A recorded jump can replay one frame after its source timestamp                                                        | src/engine/time/transport/stamps.ts:43 (jumpFrom)        |     – |     0 | low      |
| D33 | Pruning a branch's predecessor erases the stamp of a branch the tape still holds                                       | src/engine/time/transport/stamps.ts:120 (Stamps.prune)   |     – |     0 | medium   |
| D34 | Pruning a tape prefix erases the replay timing a surviving alternate branch still needs                                | src/engine/time/transport/stamps.ts:119 (Stamps.prune)   |     – |     0 | medium   |
| D35 | The stamp map can grow without bound even when the tape is bounded                                                     | src/engine/time/transport/stamps.ts:71 (Stamps)          |     – |     0 | medium   |
| D36 | A sync can skip the history floor when a reverse ramp turns between frames                                             | src/engine/time/transport/drive.ts:38 (driven)           |     – |     0 | medium   |
| D37 | A seek listener can leave the drive anchored to a time before its own seek                                             | src/engine/time/transport/drive.ts:45 (driven)           |     – |     0 | medium   |
| D38 | drivenWhen predicts a future arrival time that the drive would never reach because it stops at the history floor first | src/engine/time/transport/drive.ts:118 (drivenWhen)      |     – |     0 | medium   |
| D39 | A reverse rate write can skip waking another mix on the same transport                                                 | src/engine/time/transport/drive.ts:90 (steer)            |     – |     0 | medium   |
| D40 | Reverse playback stops at the memory boundary even after older history has been prepared                               | src/engine/time/transport/drive.ts:108 (driveFloor)      |     – |     0 | medium   |
| D41 | A drive held at rate zero never reaches a pending voice's host start                                                   | src/engine/time/transport/drive.ts:49 (driven)           |     – |     0 | medium   |
| D42 | A zero-rate drive strands future tape calls recorded at the current mix time.                                          | src/engine/time/transport/drive.ts:62 (driven)           |     – |     0 | medium   |
| D43 | A canceled clock edit can still reanchor a voice at the next wake                                                      | src/engine/time/transport/doze.ts:74 (wakeVoice)         |     – |     0 | medium   |
| D44 | Replaying multiple rate writes from one sleep moves the voice to the wrong elapsed time.                               | src/engine/time/transport/doze.ts:36 (doze)              |     – |     0 | medium   |
| D45 | A sleeping motion edit can replay in the opposite order from live playback                                             | src/engine/time/transport/doze.ts:109 (wakeMotions)      |     – |     0 | medium   |
| D46 | Waking a sleeping voice rewrites the pose of a frame already read.                                                     | src/engine/time/transport/doze.ts:81 (wakeVoice)         |     – |     0 | medium   |
| D47 | An unseen staggered subject can wait an extra stagger interval after a sleeping retarget                               | src/engine/time/transport/doze.ts:107 (wakeMotions)      |     – |     0 | medium   |
| D48 | A sleeping child clock write takes effect too early when its owner rewinds                                             | src/engine/time/transport/doze.ts:67 (wakeVoice)         |     – |     0 | medium   |
| D49 | Waking can retime a motion call that a seek already took back                                                          | src/engine/time/transport/doze.ts:96 (wakeMotions)       |     – |     0 | medium   |
| D50 | Reading ahead writes a subject's deferred fade into the live voice                                                     | src/engine/time/transport/doze.ts:61 (wakeVoice)         |     – |     0 | medium   |
| D51 | Waking an already sampled retarget can reverse its order relative to an explicit change.                               | src/engine/time/transport/doze.ts:96 (wakeMotions)       |     – |     0 | medium   |
| D52 | A reverse ramp can discard an announcement before its host timestamp                                                   | src/engine/time/transport/announce.ts:86 (landAnnounced) |     4 |     2 | medium   |
| D53 | A bare transport accumulates every clock change during sustained reverse playback                                      | src/engine/time/transport/pace.ts:291 (Pace.firstKept)   |     4 |     1 | medium   |
| D54 | Closing a ticker during wake registration leaves a listener attached                                                   | src/engine/time/transport/ticker.ts:230 (ticker.add)     |     4 |     5 | low      |
| D55 | A pause moves the timestamp of a mix time still at the history boundary                                                | src/engine/time/transport/pace.ts:291 (Pace.firstKept)   |     4 |     3 | medium   |
| D56 | Past announcements accumulate while a bare clock runs backward                                                         | src/engine/time/transport/announce.ts:86 (landAnnounced) |     4 |     3 | medium   |
| D57 | A fresh ticker calls after on a hold-only frame                                                                        | src/engine/time/transport/ticker.ts:111 (ticker)         |     5 |     1 | low      |
| D58 | An unlimited late booking window misses a newly passed announcement                                                    | src/engine/time/transport/announce.ts:77 (landAnnounced) |     5 |     3 | medium   |
| D59 | Announcing a bookable mark leaves a sleeping ticker asleep                                                             | src/engine/time/transport/announce.ts:49 (announce)      |     5 |     3 | medium   |
| D60 | An exception while checking inert stops all ticker frames                                                              | src/engine/time/transport/ticker.ts:198 (ticker.frame)   |     5 |     3 | medium   |
| D61 | A gridded ticker can draw before the grid crossing                                                                     | src/engine/time/transport/ticker.ts:153 (ticker.frame)   |     5 |     3 | medium   |
| D62 | A backward clock reset can strand a gridded ticker at the old boundary                                                 | src/engine/time/transport/ticker.ts:153 (ticker.frame)   |     5 |     3 | medium   |
| D63 | A reversing bare clock answers the wrong host timestamp for its current time                                           | src/engine/time/transport/pace.ts:139 (timeOf)           |     6 |     2 | medium   |
| D64 | A mix removed during a later scheduling callback can keep the ticker running                                           | src/engine/time/transport/ticker.ts:206 (frame)          |     6 |     1 | low      |
| D65 | A paused transport retains future marks from dropped mixes                                                             | src/engine/time/transport/announce.ts:84 (landAnnounced) |     7 |     1 | low      |
| D66 | Waking a fade overwrites the pending fade saved in history                                                             | src/engine/time/transport/doze.ts:83 (wakeVoice)         |     7 |     1 | medium   |
