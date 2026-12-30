# core.time.transport.drive: saturation

Repeated blind reviews of the area `core.time.transport.drive` (4 files, 153 lines) at the frozen commit
`93931e9d64`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D26 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.28. `skulkr ledger report core.time.transport.drive` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.26 |    $0.13 |     1.4 |
|   2 | codex  |        2 |   0 |        2 |   0 |   2 |        2.0 |    0.0 |     0.0% | $0.23 |    $0.25 |     1.4 |
|   3 | codex  |        2 |   0 |        2 |   0 |   0 |        2.0 |    0.0 |     0.0% | $0.26 |    $0.38 |     1.8 |
|   4 | codex  |        4 |   4 |        6 |   4 |   0 |       10.5 |    4.5 |    32.7% | $0.39 |    $0.19 |     2.3 |
|   5 | codex  |        5 |   2 |        8 |   3 |   3 |        9.2 |    1.2 |    13.3% | $0.36 |    $0.19 |     2.2 |
|   6 | codex  |        3 |   0 |        8 |   2 |   2 |        8.8 |    0.8 |     7.9% | $0.40 |    $0.24 |     2.6 |
|   7 | codex  |        4 |   2 |       10 |   4 |   2 |       13.4 |    3.4 |    15.6% | $0.40 |    $0.23 |     2.5 |
|   8 | codex  |        6 |   2 |       12 |   6 |   0 |       25.1 |   13.1 |    20.3% | $0.43 |    $0.23 |     2.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       16 |       68.8 |   52.8 |    41.0% |       – |
| all sources | Chao2     |        14 |       39 |        8.0 |   14.9 |    18.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                 | where                                                    | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------|------:|------:|----------|
| D1  | A sync can skip the history floor when a reverse ramp turns between frames                                             | src/engine/time/transport/drive.ts:38 (driven)           |     – |     0 | medium   |
| D2  | A seek listener can leave the drive anchored to a time before its own seek                                             | src/engine/time/transport/drive.ts:45 (driven)           |     – |     0 | medium   |
| D3  | drivenWhen predicts a future arrival time that the drive would never reach because it stops at the history floor first | src/engine/time/transport/drive.ts:118 (drivenWhen)      |     – |     0 | medium   |
| D4  | A reverse rate write can skip waking another mix on the same transport                                                 | src/engine/time/transport/drive.ts:90 (steer)            |     – |     0 | medium   |
| D5  | Reverse playback stops at the memory boundary even after older history has been prepared                               | src/engine/time/transport/drive.ts:108 (driveFloor)      |     – |     0 | medium   |
| D6  | A drive held at rate zero never reaches a pending voice's host start                                                   | src/engine/time/transport/drive.ts:49 (driven)           |     – |     0 | medium   |
| D7  | A zero-rate drive strands future tape calls recorded at the current mix time.                                          | src/engine/time/transport/drive.ts:62 (driven)           |     – |     0 | medium   |
| D8  | A host-time start misses the sync that first holds the drive at the history floor                                      | src/engine/time/transport/drive.ts:50 (driven)           |     1 |     3 | medium   |
| D9  | Retrying a failed held sync counts the same host interval twice                                                        | src/engine/time/transport/drive.ts:28 (driven)           |     1 |     3 | medium   |
| D10 | The first retained tape call loses its frame after pruning                                                             | src/engine/time/transport/stamps.ts:58 (Stamps.of)       |     – |     0 | high     |
| D11 | Calls in consecutive sync frames overwrite each other's stamp at a repeated host time                                  | src/engine/time/transport/stamps.ts:53 (Stamps.mint)     |     – |     0 | medium   |
| D12 | Tape pruning can discard a call at the next representable host timestamp                                               | src/engine/time/transport/stamps.ts:8 (above)            |     – |     0 | low      |
| D13 | A fixed held step rounds away at large finite host timestamps.                                                         | src/engine/time/transport/stamps.ts:5 (HELD)             |     – |     0 | low      |
| D14 | A late call overwrites the replay phase of earlier calls in the same frame.                                            | src/engine/time/transport/stamps.ts:89 (Stamps.mint)     |     – |     0 | medium   |
| D15 | A held jump that crosses a host-time power of two replays from the wrong origin.                                       | src/engine/time/transport/stamps.ts:12 (held)            |     – |     0 | low      |
| D16 | A new branch overwrites the first call's frame metadata on a saved branch.                                             | src/engine/time/transport/stamps.ts:95 (Stamps.put)      |     – |     0 | medium   |
| D17 | Pruning can give the surviving branch a discarded branch's stamp.                                                      | src/engine/time/transport/stamps.ts:110 (Stamps.prune)   |     – |     0 | medium   |
| D18 | Stamp metadata persists after the bounded tape evicts the corresponding entries.                                       | src/engine/time/transport/stamps.ts:66 (Stamps.made)     |     – |     0 | medium   |
| D19 | A recorded jump can replay one frame after its source timestamp                                                        | src/engine/time/transport/stamps.ts:43 (jumpFrom)        |     – |     0 | low      |
| D20 | Pruning a branch's predecessor erases the stamp of a branch the tape still holds                                       | src/engine/time/transport/stamps.ts:120 (Stamps.prune)   |     – |     0 | medium   |
| D21 | Pruning a tape prefix erases the replay timing a surviving alternate branch still needs                                | src/engine/time/transport/stamps.ts:119 (Stamps.prune)   |     – |     0 | medium   |
| D22 | The stamp map can grow without bound even when the tape is bounded                                                     | src/engine/time/transport/stamps.ts:71 (Stamps)          |     – |     0 | medium   |
| D23 | A branch cut at a repeated host timestamp keeps a mix that joined on the discarded future                              | src/engine/time/transport/joined.ts:40 (joinedHere)      |     4 |     5 | medium   |
| D24 | A host-time start can miss the sync that hands a forward drive back to the live clock                                  | src/engine/time/transport/drive.ts:67 (driven)           |     4 |     3 | medium   |
| D25 | A cue made while the drive holds can start before its requested host timestamp                                         | src/engine/time/transport/drive.ts:44 (driven)           |     4 |     3 | medium   |
| D26 | A held pin can undo a newer seek made by an onSeek listener                                                            | src/engine/time/transport/drive.ts:52 (driven)           |     4 |     5 | medium   |
| D27 | Pausing after a frame seek can strand recorded calls at the current mix time                                           | src/engine/time/transport/drive.ts:54 (driven)           |     5 |     1 | medium   |
| D28 | A discarded future can leave stamp metadata growing on a tape without eviction notices                                 | src/engine/time/transport/stamps.ts:168 (Stamps.prune)   |     5 |     1 | medium   |
| D29 | Resuming forward sync records a synthetic jump in jump-seek mode                                                       | src/engine/time/transport/drive.ts:44 (driven)           |     7 |     1 | medium   |
| D30 | Choosing a saved branch cannot restore a mix detached when that branch was replaced                                    | src/engine/time/transport/joined.ts:67 (dropReplaced)    |     7 |     1 | medium   |
| D31 | Separate branches can overwrite each other's call stamps on a tape without entry IDs                                   | src/engine/time/transport/stamps.ts:129 (Stamps.put)     |     8 |     1 | medium   |
| D32 | A held reverse drive overlooks numeric start anchors when their host time arrives                                      | src/engine/time/transport/drive.ts:58 (driven)           |     8 |     1 | medium   |
| D33 | A canceled clock edit can still reanchor a voice at the next wake                                                      | src/engine/time/transport/doze.ts:74 (wakeVoice)         |     – |     0 | medium   |
| D34 | Replaying multiple rate writes from one sleep moves the voice to the wrong elapsed time.                               | src/engine/time/transport/doze.ts:36 (doze)              |     – |     0 | medium   |
| D35 | A sleeping motion edit can replay in the opposite order from live playback                                             | src/engine/time/transport/doze.ts:109 (wakeMotions)      |     – |     0 | medium   |
| D36 | Waking a sleeping voice rewrites the pose of a frame already read.                                                     | src/engine/time/transport/doze.ts:81 (wakeVoice)         |     – |     0 | medium   |
| D37 | An unseen staggered subject can wait an extra stagger interval after a sleeping retarget                               | src/engine/time/transport/doze.ts:107 (wakeMotions)      |     – |     0 | medium   |
| D38 | A sleeping child clock write takes effect too early when its owner rewinds                                             | src/engine/time/transport/doze.ts:67 (wakeVoice)         |     – |     0 | medium   |
| D39 | Waking can retime a motion call that a seek already took back                                                          | src/engine/time/transport/doze.ts:96 (wakeMotions)       |     – |     0 | medium   |
| D40 | Reading ahead writes a subject's deferred fade into the live voice                                                     | src/engine/time/transport/doze.ts:61 (wakeVoice)         |     – |     0 | medium   |
| D41 | Waking an already sampled retarget can reverse its order relative to an explicit change.                               | src/engine/time/transport/doze.ts:96 (wakeMotions)       |     – |     0 | medium   |
| D42 | Closing a ticker during wake registration leaves a listener attached                                                   | src/engine/time/transport/ticker.ts:230 (ticker.add)     |     – |     0 | low      |
| D43 | A fresh ticker calls after on a hold-only frame                                                                        | src/engine/time/transport/ticker.ts:111 (ticker)         |     – |     0 | low      |
| D44 | An exception while checking inert stops all ticker frames                                                              | src/engine/time/transport/ticker.ts:198 (ticker.frame)   |     – |     0 | medium   |
| D45 | A gridded ticker can draw before the grid crossing                                                                     | src/engine/time/transport/ticker.ts:153 (ticker.frame)   |     – |     0 | medium   |
| D46 | A backward clock reset can strand a gridded ticker at the old boundary                                                 | src/engine/time/transport/ticker.ts:153 (ticker.frame)   |     – |     0 | medium   |
| D47 | A mix removed during a later scheduling callback can keep the ticker running                                           | src/engine/time/transport/ticker.ts:206 (frame)          |     – |     0 | low      |
| D48 | Resuming a paused clock rewrites retained announcements from the pause                                                 | src/engine/time/transport/pace.ts:198 (Pace.firstKept)   |     – |     0 | medium   |
| D49 | A bare transport can answer an old timestamp for a time ahead of its reverse clock                                     | src/engine/time/transport/pace.ts:96 (Pace.timeOf)       |     – |     0 | medium   |
| D50 | The pace log grows indefinitely while a paused transport is repeatedly rebased.                                        | src/engine/time/transport/pace.ts:178 (Pace.hold)        |     – |     0 | medium   |
| D51 | A rate change without history rewrites the timestamps of earlier marks                                                 | src/engine/time/transport/pace.ts:154 (Pace.change)      |     – |     0 | medium   |
| D52 | A held interval reads as advancing and then jumping back                                                               | src/engine/time/transport/pace.ts:162 (Pace.hold)        |     – |     0 | low      |
| D53 | A bare transport maps a time to the wrong host time when its clock descends                                            | src/engine/time/transport/pace.ts:95 (Pace.timeOf)       |     – |     0 | medium   |
| D54 | A reverse ramp can discard an announcement before its host timestamp                                                   | src/engine/time/transport/announce.ts:86 (landAnnounced) |     – |     0 | medium   |
| D55 | A bare transport accumulates every clock change during sustained reverse playback                                      | src/engine/time/transport/pace.ts:291 (Pace.firstKept)   |     – |     0 | medium   |
| D56 | A pause moves the timestamp of a mix time still at the history boundary                                                | src/engine/time/transport/pace.ts:291 (Pace.firstKept)   |     – |     0 | medium   |
| D57 | Past announcements accumulate while a bare clock runs backward                                                         | src/engine/time/transport/announce.ts:86 (landAnnounced) |     – |     0 | medium   |
| D58 | An unlimited late booking window misses a newly passed announcement                                                    | src/engine/time/transport/announce.ts:77 (landAnnounced) |     – |     0 | medium   |
| D59 | Announcing a bookable mark leaves a sleeping ticker asleep                                                             | src/engine/time/transport/announce.ts:49 (announce)      |     – |     0 | medium   |
| D60 | A reversing bare clock answers the wrong host timestamp for its current time                                           | src/engine/time/transport/pace.ts:139 (timeOf)           |     – |     0 | medium   |
| D61 | A paused transport retains future marks from dropped mixes                                                             | src/engine/time/transport/announce.ts:84 (landAnnounced) |     – |     0 | low      |
| D62 | Waking a fade overwrites the pending fade saved in history                                                             | src/engine/time/transport/doze.ts:83 (wakeVoice)         |     – |     0 | medium   |
