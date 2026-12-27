# core.voice.gone.lives: saturation

Repeated blind reviews of the area `core.voice.gone.lives` (3 files, 877 lines) at the frozen commit
`3e9260fb70`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Stopped: the next defect would cost about $0.42, over the limit of $0.37 (4× the $0.09 going rate). The next defect should cost about $0.42. `skulkr ledger report core.voice.gone.lives` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   3 |        5 |   5 |   0 |          – |      – |        – | $0.36 |    $0.07 |     3.3 |
|   2 | codex  |        3 |   0 |        6 |   4 |   2 |        8.0 |    2.0 |    25.0% | $0.34 |    $0.12 |     3.0 |
|   3 | codex  |        6 |   3 |       10 |   6 |   4 |       13.0 |    3.0 |    25.7% | $0.38 |    $0.11 |     3.1 |
|   4 | codex  |        5 |   5 |       15 |  11 |   4 |       26.3 |   11.3 |    46.6% | $0.46 |    $0.10 |     3.3 |
|   5 | codex  |        4 |   1 |       16 |   9 |   7 |       20.6 |    4.6 |    28.2% | $0.57 |    $0.13 |     3.7 |
|   6 | codex  |        4 |   1 |       17 |   8 |   8 |       20.3 |    3.3 |    21.2% | $0.46 |    $0.15 |     3.1 |
|   7 | codex  |        5 |   2 |       19 |  10 |   5 |       27.6 |    8.6 |    26.8% | $0.55 |    $0.16 |     4.2 |
|   8 | codex  |        6 |   0 |       19 |   8 |   6 |       23.7 |    4.7 |    17.3% | $0.52 |    $0.19 |     3.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        9 |        9.8 |    0.8 |     5.6% |       – |
| all sources | Chao2     |        20 |       56 |        8.0 |    9.6 |    13.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                     | where                                                                                              | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Paging a voice loses released motion runs still needed for rewind                                          | src/engine/voice/gone/revive.ts:132 (packVoice)                                                    |     – |     0 | high     |
| D2  | Paging loses changes queued for subjects that have never been probed                                       | src/engine/voice/gone/revive.ts:137 (packVoice)                                                    |     – |     0 | medium   |
| D3  | Paged voices lose the frame time at which a backdated departure was decided                                | src/engine/voice/gone/revive.ts:121 (pageVoice)                                                    |     – |     0 | medium   |
| D4  | Repeated paging accumulates finalizer registrations on a retained handle                                   | src/engine/voice/gone/revive.ts:82 (Outs.add)                                                      |     – |     0 | medium   |
| D5  | Paging overwrites stretches when their change frames interleave                                            | src/engine/voice/gone/lives.ts:240 (prune)                                                         |     – |     0 | medium   |
| D6  | Restoring stretches collapses distinct changes made in one frame at one voice time                         | src/engine/voice/gone/lives.ts:27 (same)                                                           |     – |     0 | medium   |
| D7  | Paging two releases of one subject in a frame loses its first life                                         | src/engine/voice/gone/lives.ts:66 (release)                                                        |     – |     0 | medium   |
| D8  | Pruning at the inclusive history edge loses the pose read before a late change                             | src/engine/voice/gone/lives.ts:207 (outlived)                                                      |     – |     0 | medium   |
| D9  | Released motion history treats signed zeros as different subject IDs                                       | src/engine/voice/gone/lives.ts:150 (runThen)                                                       |     – |     0 | low      |
| D10 | Paging a retired voice loses step-send counts still held in memory                                         | src/engine/voice/gone/revive.ts:139 (packVoice)                                                    |     – |     0 | medium   |
| D11 | A revived voice uses retirement-time band state for earlier frames                                         | src/engine/voice/gone/revive.ts:139 (packVoice)                                                    |     – |     0 | medium   |
| D12 | A live motion patch retains expired released runs until another known subject is dropped                   | src/engine/voice/gone/lives.ts:63 (release)                                                        |     2 |     1 | medium   |
| D13 | Paged stretches can be restored into the life before a same-frame drop                                     | src/engine/voice/gone/lives.ts:209 (restretch)                                                     |     – |     0 | medium   |
| D14 | Release history grows without advancing mix time during a pause                                            | src/engine/voice/gone/lives.ts:68 (release)                                                        |     – |     0 | medium   |
| D15 | Paging a retired voice can remove release history from a patch that still plays                            | src/engine/voice/gone/revive.ts:129 (pageVoice)                                                    |     – |     0 | medium   |
| D16 | The missing paged voice check skips an earlier paused frame at the retirement timestamp                    | src/engine/voice/gone/revive.ts:106 (Outs.missing)                                                 |     – |     0 | medium   |
| D17 | A revived pending voice loses live updates to its start anchor                                             | src/engine/voice/gone/revive.ts:248 (reviveVoice)                                                  |     – |     0 | medium   |
| D18 | A revived voice asks for stagger answers it already gave                                                   | src/engine/voice/gone/revive.ts:162 (packVoice)                                                    |     – |     0 | medium   |
| D19 | Motion stretches accumulate while a history-backed mix is paused.                                          | src/engine/voice/gone/lives.ts:277 (outlived)                                                      |     – |     0 | medium   |
| D20 | The stretch paging cache keeps otherwise forgotten object subjects alive.                                  | src/engine/voice/gone/lives.ts:341 (prune)                                                         |     – |     0 | medium   |
| D21 | Paging an earlier voice can save a later voice's motion run in its place.                                  | src/engine/voice/gone/revive.ts:179 (packVoice)                                                    |     1 |     2 | medium   |
| D22 | Recueing a motion patch can file an earlier voice's released runs under the new voice.                     | src/engine/voice/gone/lives.ts:123 (pageReleased)                                                  |     – |     0 | medium   |
| D23 | Paging a revived motion voice again can omit the release history of a subject dropped after revival.       | src/engine/voice/gone/revive.ts:137 (pageVoice), src/engine/voice/gone/revive.ts:253 (reviveVoice) |     – |     0 | medium   |
| D24 | Revived voices lose their explicit spatial bounds.                                                         | src/engine/voice/gone/revive.ts:266 (reviveVoice)                                                  |     – |     0 | medium   |
| D25 | After out-of-order retargets, stretch paging can omit the stretch active at a historical read.             | src/engine/voice/gone/lives.ts:290 (byFrame)                                                       |     3 |     1 | medium   |
| D26 | Revived motion patches lose their channel's geometry.                                                      | src/engine/voice/gone/revive.ts:265 (reviveVoice)                                                  |     – |     0 | medium   |
| D27 | Whole-voice paging drops the remaining send log of a departed subject.                                     | src/engine/voice/gone/revive.ts:163 (pageSends)                                                    |     – |     0 | medium   |
| D28 | A restored motion throws when committing a change from an immutable store record.                          | src/engine/voice/gone/lives.ts:186 (unpack)                                                        |     – |     0 | medium   |
| D29 | Revival can split a motion patch that two voices originally shared.                                        | src/engine/voice/gone/revive.ts:264 (reviveVoice)                                                  |     – |     0 | medium   |
| D30 | A revived voice that stays done can no longer archive new subject releases.                                | src/engine/voice/gone/revive.ts:315 (reviveVoice)                                                  |     – |     0 | medium   |
| D31 | Seeking into a revived voice throws when its archived control log is immutable.                            | src/engine/voice/gone/revive.ts:299 (reviveVoice)                                                  |     1 |     1 | medium   |
| D32 | Reviving a voice can overwrite a live voice's motion run.                                                  | src/engine/voice/gone/revive.ts:359 (reviveVoice)                                                  |     1 |     2 | medium   |
| D33 | A revived replacement loses the velocity loan for an unread subject.                                       | src/engine/voice/gone/revive.ts:217 (packVoice)                                                    |     1 |     2 | medium   |
| D34 | Pruning retains every prior version of a repeatedly revised stretch.                                       | src/engine/voice/gone/lives.ts:476 (prune)                                                         |     1 |     2 | medium   |
| D35 | Paging released lives can omit a subject life needed for a frame read inside a pause.                      | src/engine/voice/gone/lives.ts:172 (pageLives)                                                     |     3 |     1 | medium   |
| D36 | Dropping an unread replacement subject erases its inherited pre-drop velocity from history.                | src/engine/voice/gone/lives.ts:95 (release)                                                        |     3 |     1 | medium   |
| D37 | A retained patch can keep strong references to released subjects after its voice leaves history.           | src/engine/voice/gone/lives.ts:104 (release)                                                       |     3 |     1 | medium   |
| D38 | Departed anchors lose the first or last cued voice when completion order differs                           | src/engine/voice/gone/departed.ts:125 (DepartedIndex.hold)                                         |     – |     0 | medium   |
| D39 | Earliest and latest queries lose mark-time extrema after departure                                         | src/engine/voice/gone/departed.ts:78 (DepartedIndex.add)                                           |     – |     0 | medium   |
| D40 | Combined filters lose matches that are interior to each individual filter                                  | src/engine/voice/gone/departed.ts:83 (DepartedIndex.add)                                           |     – |     0 | medium   |
| D41 | A nested owner can leave its children's departed scopes behind                                             | src/engine/voice/gone/departed.ts:58 (DepartedIndex.add)                                           |     – |     0 | medium   |
| D42 | Dropping owners leaves empty maps for their transient scores                                               | src/engine/voice/gone/departed.ts:92 (DepartedIndex.dropOwner)                                     |     – |     0 | medium   |
| D43 | Explicit score queries lose a child's marks when its owner leaves                                          | src/engine/voice/gone/departed.ts:87 (DepartedIndex.add)                                           |     – |     0 | medium   |
| D44 | A departed child's frozen mark drifts as its surviving owner's clock advances.                             | src/engine/voice/gone/departed.ts:60 (DepartedIndex.add)                                           |     – |     0 | medium   |
| D45 | A next anchor can lose its nearest future start after cancellations.                                       | src/engine/voice/gone/departed.ts:125 (DepartedIndex.hold)                                         |     – |     0 | low      |
| D46 | A departed child can lose a mark that becomes the next mark after its owner seeks                          | src/engine/voice/gone/departed.ts:183 (DepartedIndex.put)                                          |     – |     0 | medium   |
| D47 | Distinct names and tags can collapse into one departure bucket                                             | src/engine/voice/gone/departed.ts:260 (keyOf)                                                      |     – |     0 | low      |
| D48 | Pausing an owner can erase a child's future mark from next queries                                         | src/engine/voice/gone/departed.ts:200 (pass)                                                       |     – |     0 | medium   |
| D49 | A stored voice can still answer anchors after a seek removes its cue                                       | src/engine/voice/gone/departed.ts:109 (add)                                                        |     – |     0 | medium   |
| D50 | Forgetting a child while its owner is paused permanently moves its start mark                              | src/engine/voice/gone/departed.ts:92 (add)                                                         |     – |     0 | medium   |
| D51 | Future-only departures stay resident after their marks pass                                                | src/engine/voice/gone/departed.ts:199 (DepartedIndex.pass)                                         |     – |     0 | medium   |
| D52 | Rewinding before a paged voice's departure leaves its discarded marks in the index.                        | src/engine/voice/gone/departed.ts:218 (DepartedIndex.back)                                         |     – |     0 | medium   |
| D53 | A forgotten voice returns an inherited function for an absent custom mark named constructor.               | src/engine/voice/gone/departed.ts:68 (departedMark)                                                |     – |     0 | low      |
| D54 | Departure pruning drops the next mark for a pending voice placed in the past.                              | src/engine/voice/gone/departed.ts:205 (DepartedIndex.pass)                                         |     – |     0 | medium   |
| D55 | A source mix prunes a departed mark before a later mix on the same transport can use it as a start anchor. | src/engine/voice/gone/departed.ts:205 (DepartedIndex.pass)                                         |     – |     0 | medium   |
| D56 | A paused owner retimes its departed child's past marks to the pause                                        | src/engine/voice/gone/departed.ts:71 (departedMark)                                                |     4 |     4 | medium   |
| D57 | A backdated cue cannot use even a retained departure for its next mark                                     | src/engine/voice/gone/departed.ts:77 (departureReach)                                              |     4 |     4 | medium   |
| D58 | A paged mix keeps every completed voice's departure in RAM                                                 | src/engine/voice/gone/departed.ts:77 (departureReach)                                              |     4 |     4 | medium   |
| D59 | A failed stretch page is counted again on every retry                                                      | src/engine/voice/gone/lives.ts:504 (prune)                                                         |     4 |     3 | low      |
| D60 | Expiring a finished voice can erase a newer subject release that a rewind still needs                      | src/engine/voice/gone/release.ts:15 (release)                                                      |     4 |     1 | medium   |
| D61 | A forgotten child's start mark loses its absolute floor when its owner's clock is stationary               | src/engine/voice/gone/departed.ts:71 (departedMark)                                                |     5 |     3 | medium   |
| D62 | Syncing one mix can expire motion releases that belong to a mix on another transport                       | src/engine/voice/gone/lives.ts:124 (expireReleased)                                                |     6 |     2 | medium   |
| D63 | Dropping a GPU-prepared subject erases its recorded first pose                                             | src/engine/voice/gone/lives.ts:88 (release)                                                        |     7 |     1 | medium   |
| D64 | A named multilayer show cue loses inherited custom marks when it departs                                   | src/engine/voice/gone/departed.ts:115 (DepartedIndex.add)                                          |     7 |     2 | medium   |
