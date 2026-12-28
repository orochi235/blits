# core.voice.stagger: saturation

Repeated blind reviews of the area `core.voice.stagger` (6 files, 530 lines) at the frozen commit
`d745a1a2e9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D25 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.22. `skulkr ledger report core.voice.stagger` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        9 |   9 |        9 |   9 |   0 |          – |      – |        – | $0.22 |    $0.02 |     1.9 |
|   2 | codex  |       10 |   4 |       13 |   7 |   6 |       15.0 |    2.0 |    13.6% | $0.24 |    $0.04 |     2.2 |
|   3 | codex  |        8 |   2 |       15 |   7 |   4 |       19.1 |    4.1 |    16.5% | $0.29 |    $0.05 |     2.0 |
|   4 | codex  |        3 |   2 |       17 |   9 |   4 |       24.6 |    7.6 |    23.9% | $0.40 |    $0.07 |     2.1 |
|   5 | codex  |        5 |   3 |       20 |  11 |   5 |       29.7 |    9.7 |    27.2% | $0.49 |    $0.08 |     2.7 |
|   6 | codex  |        7 |   2 |       22 |  11 |   7 |       29.2 |    7.2 |    23.7% | $0.59 |    $0.10 |     3.4 |
|   7 | codex  |        5 |   5 |       27 |  16 |   7 |       42.7 |   15.7 |    33.2% | $0.32 |    $0.09 |     2.1 |
|   8 | codex  |        4 |   1 |       28 |  14 |  10 |       36.6 |    8.6 |    25.3% | $0.46 |    $0.11 |     3.0 |
|   9 | codex  |        4 |   2 |       30 |  16 |   8 |       44.2 |   14.2 |    28.4% | $0.51 |    $0.12 |     3.5 |
|  10 | codex  |        6 |   2 |       32 |  15 |  10 |       42.1 |   10.1 |    23.3% | $0.45 |    $0.12 |     3.0 |
|  11 | codex  |        6 |   2 |       34 |  17 |   8 |       50.4 |   16.4 |    25.1% | $0.35 |    $0.13 |     2.4 |
|  12 | codex  |        5 |   2 |       36 |  18 |   9 |       52.5 |   16.5 |    24.6% | $0.48 |    $0.13 |     3.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       14 |       24.2 |   10.2 |    20.9% |       – |
| all sources | Chao2     |        12 |       36 |       12.0 |   16.5 |    24.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                    | where                                                       | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------|-------------------------------------------------------------|------:|------:|----------|
| D1  | Reviving an unnamed motion subject without history can use two different staggers                         | src/engine/voice/stagger/delay.ts:50 (delayAhead)           |     1 |     2 | medium   |
| D2  | A held revive delay can expire before the subject's first probe                                           | src/engine/voice/stagger/staggers.ts:184 (shed)             |     1 |     2 | medium   |
| D3  | Replay treats NaN stagger answers as subject departures                                                   | src/engine/voice/stagger/staggers.ts:22 (isLeaving)         |     1 |     3 | low      |
| D4  | Expired stagger answers retain dropped objects until another journal write                                | src/engine/voice/stagger/staggers.ts:176 (push)             |     1 |     3 | medium   |
| D5  | Dropping an unprobed revived subject leaves its reserved delay behind                                     | src/engine/voice/stagger/staggers.ts:101 (leave)            |     1 |     3 | medium   |
| D6  | Read ahead misses a new stagger after dropping a long-lived subject                                       | src/engine/voice/stagger/staggers.ts:115 (leave)            |     1 |     1 | medium   |
| D7  | Retired shared motion patches accumulate in the stray registry                                            | src/engine/voice/stagger/strays.ts:25 (unplay)              |     1 |     3 | medium   |
| D8  | A new tape branch can consume a discarded branch's stagger answers                                        | src/engine/voice/stagger/staggers.ts:103 (leave)            |     1 |     1 | medium   |
| D9  | Seeking before a shared motion cue can strand its patch in the broad stray set                            | src/engine/voice/stagger/strays.ts:31 (unplay)              |     1 |     1 | medium   |
| D10 | Seeking backward past a stagger reservation leaves the future reservation in place.                       | src/engine/voice/stagger/staggers.ts:126 (Staggers.back)    |     2 |     1 | medium   |
| D11 | A replayed revival can consume the next drop and skip its own delay.                                      | src/engine/voice/stagger/staggers.ts:103 (Staggers.leave)   |     2 |     2 | medium   |
| D12 | Stagger history grows without bound while the mix clock is paused.                                        | src/engine/voice/stagger/staggers.ts:187 (Staggers.shed)    |     2 |     2 | medium   |
| D13 | A shared motion loses its clock when its newest voice retires.                                            | src/engine/voice/stagger/strays.ts:30 (unplay)              |     2 |     1 | medium   |
| D14 | Disabling history causes read-ahead to discard a held stagger answer.                                     | src/engine/voice/stagger/delay.ts:39 (delayAhead)           |     3 |     1 | medium   |
| D15 | A stagger reservation made before the first sync prevents all subsequent stagger history eviction.        | src/engine/voice/stagger/staggers.ts:184 (Staggers.shed)    |     3 |     1 | medium   |
| D16 | Seeking back discards a revival's reserved stagger delay, so the replayed revival cannot reuse it         | src/engine/voice/stagger/staggers.ts:217 (back)             |     4 |     2 | medium   |
| D17 | A retarget invalidates only one voice when several voices share a motion patch                            | src/engine/voice/stagger/strays.ts:141 (unshow)             |     4 |     1 | medium   |
| D18 | Stagger history keeps trace-only subjects past the history window instead of pruning them                 | src/engine/voice/stagger/staggers.ts:277 (Staggers.prune)   |     5 |     2 | medium   |
| D19 | Projecting across a fade and a later revival reuses the motion run that the fade released                 | src/engine/voice/stagger/strays.ts:205 (changeAhead)        |     5 |     2 | medium   |
| D20 | Fading a motion that is still waiting to start exposes its clock before the scheduled start               | src/engine/voice/stagger/strays.ts:263 (timeIn)             |     5 |     1 | medium   |
| D21 | Replaying the same meeting repeatedly leaves spent journal entries that prune never removes               | src/engine/voice/stagger/staggers.ts:283 (Staggers.prune)   |     6 |     1 | medium   |
| D22 | After a shared motion's last voice leaves, its retired subjects can no longer be dropped                  | src/engine/voice/stagger/strays.ts:49 (unplay)              |     6 |     1 | medium   |
| D23 | A motion retarget inside an existing stagger asks for a different delay                                   | src/engine/voice/stagger/strays.ts:360 (firstTime)          |     7 |     3 | medium   |
| D24 | A throwing stagger callback leaves a faded subject revived                                                | src/engine/voice/stagger/strays.ts:174 (motionOwner.revive) |     7 |     4 | medium   |
| D25 | History-free traces keep every trace-only primitive subject on the live voice                             | src/engine/voice/stagger/delay.ts:107 (delayAhead)          |     7 |     5 | medium   |
| D26 | An unprobed motion revival leaves its delay journal pinned after the voice expires                        | src/engine/voice/stagger/staggers.ts:485 (Staggers.prune)   |     7 |     4 | medium   |
| D27 | A revival at a held clock time can lend its old stagger to a new tape branch                              | src/engine/voice/stagger/strays.ts:176 (motionOwner.revive) |     7 |     2 | medium   |
| D28 | A revival can stamp a retarget against a stagger delay that its subject never uses                        | src/engine/voice/stagger/delay.ts:93 (delayAhead)           |     8 |     1 | medium   |
| D29 | Retiring a shared patch also discards the last voice's readable motion                                    | src/engine/voice/stagger/strays.ts:67 (unplay)              |     9 |     3 | medium   |
| D30 | Dropping a subject after its only motion voice retires leaves the old run readable                        | src/engine/voice/stagger/strays.ts:69 (unplay)              |     9 |     1 | medium   |
| D31 | Timing can report a different stagger from the one recorded by a meeting made inside the stagger callback | src/engine/voice/stagger/delay.ts:93 (delayAhead)           |    10 |     1 | medium   |
| D32 | Switching stagger branches repeatedly at a fixed frame grows the stagger journal                          | src/engine/voice/stagger/staggers.ts:343 (Staggers.fork)    |    10 |     1 | medium   |
| D33 | Saving a branch can move its first stagger answer behind a later drop                                     | src/engine/voice/stagger/staggers.ts:343 (fork)             |    11 |     2 | medium   |
| D34 | Stagger answers expire before the store-backed history that needs them                                    | src/engine/voice/stagger/ledger.ts:8 (pruneStaggers)        |    11 |     1 | medium   |
| D35 | Retiring a shared motion's last voice on one mix erases runs still playing on another mix                 | src/engine/voice/stagger/strays.ts:51 (unplay)              |    12 |     1 | medium   |
| D36 | Projecting an untimed revival starts its tween before the first live sample could start it                | src/engine/voice/stagger/strays.ts:275 (changeAhead)        |    12 |     1 | medium   |
