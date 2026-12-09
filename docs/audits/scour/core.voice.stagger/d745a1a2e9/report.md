# core.voice.stagger: saturation

Repeated blind reviews of the area `core.voice.stagger` (4 files, 530 lines) at the frozen commit
`d745a1a2e9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (16.9%). The next defect should cost about $0.24. `skulkr scour report core.voice.stagger` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        9 |   9 |        9 |   9 |   0 |          – |      – |        – | $0.22 |    $0.02 |     1.9 |
|   2 | codex  |       10 |   4 |       13 |   7 |   6 |       15.0 |    2.0 |    13.6% | $0.24 |    $0.04 |     2.2 |
|   3 | codex  |        8 |   2 |       15 |   7 |   4 |       19.1 |    4.1 |    16.5% | $0.29 |    $0.05 |     2.0 |
|   4 | codex  |        3 |   2 |       17 |   8 |   5 |       21.8 |    4.8 |    18.8% | $0.40 |    $0.07 |     2.1 |
|   5 | codex  |        5 |   3 |       20 |   9 |   7 |       24.6 |    4.6 |    18.5% | $0.49 |    $0.08 |     2.7 |
|   6 | codex  |        7 |   2 |       22 |   9 |   6 |       27.6 |    5.6 |    16.9% | $0.59 |    $0.10 |     3.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       11 |       15.1 |    4.1 |    29.7% |       – |
| all sources | Chao2     |         6 |       22 |        6.0 |    5.6 |    16.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                             | where                                                     | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------|-----------------------------------------------------------|------:|------:|----------|
| D1  | Reviving an unnamed motion subject without history can use two different staggers                  | src/engine/voice/stagger/delay.ts:50 (delayAhead)         |     1 |     2 | medium   |
| D2  | A held revive delay can expire before the subject's first probe                                    | src/engine/voice/stagger/staggers.ts:184 (shed)           |     1 |     2 | medium   |
| D3  | Replay treats NaN stagger answers as subject departures                                            | src/engine/voice/stagger/staggers.ts:22 (isLeaving)       |     1 |     3 | low      |
| D4  | Expired stagger answers retain dropped objects until another journal write                         | src/engine/voice/stagger/staggers.ts:176 (push)           |     1 |     3 | medium   |
| D5  | Dropping an unprobed revived subject leaves its reserved delay behind                              | src/engine/voice/stagger/staggers.ts:101 (leave)          |     1 |     3 | medium   |
| D6  | Read ahead misses a new stagger after dropping a long-lived subject                                | src/engine/voice/stagger/staggers.ts:115 (leave)          |     1 |     1 | medium   |
| D7  | Retired shared motion patches accumulate in the stray registry                                     | src/engine/voice/stagger/strays.ts:25 (unplay)            |     1 |     3 | medium   |
| D8  | A new tape branch can consume a discarded branch's stagger answers                                 | src/engine/voice/stagger/staggers.ts:103 (leave)          |     1 |     3 | medium   |
| D9  | Seeking before a shared motion cue can strand its patch in the broad stray set                     | src/engine/voice/stagger/strays.ts:31 (unplay)            |     1 |     1 | medium   |
| D10 | Seeking backward past a stagger reservation leaves the future reservation in place.                | src/engine/voice/stagger/staggers.ts:126 (Staggers.back)  |     2 |     1 | medium   |
| D11 | A replayed revival can consume the next drop and skip its own delay.                               | src/engine/voice/stagger/staggers.ts:103 (Staggers.leave) |     2 |     3 | medium   |
| D12 | Stagger history grows without bound while the mix clock is paused.                                 | src/engine/voice/stagger/staggers.ts:187 (Staggers.shed)  |     2 |     3 | medium   |
| D13 | A shared motion loses its clock when its newest voice retires.                                     | src/engine/voice/stagger/strays.ts:30 (unplay)            |     2 |     1 | medium   |
| D14 | Disabling history causes read-ahead to discard a held stagger answer.                              | src/engine/voice/stagger/delay.ts:39 (delayAhead)         |     3 |     1 | medium   |
| D15 | A stagger reservation made before the first sync prevents all subsequent stagger history eviction. | src/engine/voice/stagger/staggers.ts:184 (Staggers.shed)  |     3 |     2 | medium   |
| D16 | Seeking back discards a revival's reserved stagger delay, so the replayed revival cannot reuse it  | src/engine/voice/stagger/staggers.ts:217 (back)           |     4 |     2 | medium   |
| D17 | A retarget invalidates only one voice when several voices share a motion patch                     | src/engine/voice/stagger/strays.ts:141 (unshow)           |     4 |     1 | medium   |
| D18 | Stagger history keeps trace-only subjects past the history window instead of pruning them          | src/engine/voice/stagger/staggers.ts:277 (Staggers.prune) |     5 |     2 | medium   |
| D19 | Projecting across a fade and a later revival reuses the motion run that the fade released          | src/engine/voice/stagger/strays.ts:205 (changeAhead)      |     5 |     2 | medium   |
| D20 | Fading a motion that is still waiting to start exposes its clock before the scheduled start        | src/engine/voice/stagger/strays.ts:263 (timeIn)           |     5 |     1 | medium   |
| D21 | Replaying the same meeting repeatedly leaves spent journal entries that prune never removes        | src/engine/voice/stagger/staggers.ts:283 (Staggers.prune) |     6 |     1 | medium   |
| D22 | After a shared motion's last voice leaves, its retired subjects can no longer be dropped           | src/engine/voice/stagger/strays.ts:49 (unplay)            |     6 |     1 | medium   |
