# core.voice.stagger.strays: saturation

Repeated blind reviews of the area `core.voice.stagger.strays` (2 files, 499 lines) at the frozen commit
`ea8ecdf6b0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D19 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.26. `skulkr ledger report core.voice.stagger.strays` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.37 |    $0.09 |     2.8 |
|   2 | codex  |        2 |   2 |        6 |   6 |   0 |       13.5 |    7.5 |    71.4% | $0.38 |    $0.12 |     2.8 |
|   3 | codex  |        5 |   3 |        9 |   7 |   2 |       17.2 |    8.2 |    49.5% | $0.35 |    $0.12 |     2.1 |
|   4 | codex  |        5 |   1 |       10 |   5 |   4 |       12.3 |    2.3 |    20.4% | $0.37 |    $0.15 |     2.5 |
|   5 | codex  |        4 |   2 |       12 |   6 |   5 |       14.9 |    2.9 |    21.2% | $0.34 |    $0.15 |     2.3 |
|   6 | codex  |        4 |   1 |       13 |   7 |   3 |       19.8 |    6.8 |    24.9% | $0.42 |    $0.17 |     2.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        18 |       26 |       44.5 |   18.5 |    28.0% |       – |
| all sources | Chao2     |        18 |       26 |        6.0 |   18.5 |    28.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                      | where                                                                  | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------|------------------------------------------------------------------------|------:|------:|----------|
| D1  | Retired shared motion patches accumulate in the stray registry                              | src/engine/voice/stagger/strays.ts:25 (unplay)                         |     – |     0 | medium   |
| D2  | Seeking before a shared motion cue can strand its patch in the broad stray set              | src/engine/voice/stagger/strays.ts:31 (unplay)                         |     – |     0 | medium   |
| D3  | A shared motion loses its clock when its newest voice retires.                              | src/engine/voice/stagger/strays.ts:30 (unplay)                         |     – |     0 | medium   |
| D4  | A retarget invalidates only one voice when several voices share a motion patch              | src/engine/voice/stagger/strays.ts:141 (unshow)                        |     – |     0 | medium   |
| D5  | Projecting across a fade and a later revival reuses the motion run that the fade released   | src/engine/voice/stagger/strays.ts:205 (changeAhead)                   |     – |     0 | medium   |
| D6  | Fading a motion that is still waiting to start exposes its clock before the scheduled start | src/engine/voice/stagger/strays.ts:263 (timeIn)                        |     – |     0 | medium   |
| D7  | After a shared motion's last voice leaves, its retired subjects can no longer be dropped    | src/engine/voice/stagger/strays.ts:49 (unplay)                         |     – |     0 | medium   |
| D8  | A motion retarget inside an existing stagger asks for a different delay                     | src/engine/voice/stagger/strays.ts:360 (firstTime)                     |     – |     0 | medium   |
| D9  | A throwing stagger callback leaves a faded subject revived                                  | src/engine/voice/stagger/strays.ts:174 (motionOwner.revive)            |     – |     0 | medium   |
| D10 | A revival at a held clock time can lend its old stagger to a new tape branch                | src/engine/voice/stagger/strays.ts:176 (motionOwner.revive)            |     – |     0 | medium   |
| D11 | Retiring a shared patch also discards the last voice's readable motion                      | src/engine/voice/stagger/strays.ts:67 (unplay)                         |     – |     0 | medium   |
| D12 | Dropping a subject after its only motion voice retires leaves the old run readable          | src/engine/voice/stagger/strays.ts:69 (unplay)                         |     – |     0 | medium   |
| D13 | Retiring a shared motion's last voice on one mix erases runs still playing on another mix   | src/engine/voice/stagger/strays.ts:51 (unplay)                         |     – |     0 | medium   |
| D14 | Projecting an untimed revival starts its tween before the first live sample could start it  | src/engine/voice/stagger/strays.ts:275 (changeAhead)                   |     1 |     1 | medium   |
| D15 | Retargets accumulate duplicate invalidations while the current frame stays open             | src/engine/voice/stagger/strays.ts:260 (unshow)                        |     1 |     2 | medium   |
| D16 | A replayed sleeping retarget loses the delay still owed at the time of the write            | src/engine/voice/stagger/strays.ts:299 (recordChange)                  |     1 |     3 | medium   |
| D17 | The weak iterable registry retains and scans its historical peak after explicit drops       | src/engine/voice/stagger/stray-subjects.ts:31 (StraySubjects iterator) |     1 |     2 | low      |
| D18 | An unseen staggered subject can lose a stretch its second voice still needs                 | src/engine/voice/stagger/strays.ts:135 (motionOwner.least)             |     1 |     1 | medium   |
| D19 | Projecting a revival resets a motion run that another voice kept alive                      | src/engine/voice/stagger/strays.ts:359 (changeAhead)                   |     2 |     5 | medium   |
| D20 | Seeking back across a drop does not restore a retired patch's run after its voice ages out  | src/engine/voice/stagger/strays.ts:40 (dropFromPlayed)                 |     2 |     1 | medium   |
| D21 | A projected wake dates an unstarted staggered retarget too late                             | src/engine/voice/stagger/strays.ts:336 (changeAhead)                   |     3 |     2 | medium   |
| D22 | A projected revival can apply a sleeping set before its recorded wake                       | src/engine/voice/stagger/strays.ts:392 (changeAhead)                   |     3 |     3 | medium   |
| D23 | A projected drop misses runs held only by retired patches                                   | src/engine/voice/stagger/strays.ts:40 (dropFromPlayed)                 |     3 |     1 | medium   |
| D24 | An untimed write calls a named voice's stagger callback on a subject that voice excludes    | src/engine/voice/stagger/strays.ts:456 (firstTime)                     |     4 |     1 | medium   |
| D25 | A departing voice registers dropped subject IDs again                                       | src/engine/voice/stagger/strays.ts:85 (unplay)                         |     5 |     1 | medium   |
| D26 | Projecting an unwoken retarget applies its revival after intervening calls                  | src/engine/voice/stagger/strays.ts:329 (changeAhead)                   |     5 |     1 | medium   |
| D27 | Dropping a subject leaves sleeping motion writes holding it until another sync              | src/engine/voice/stagger/strays.ts:170 (motionOwner.doze)              |     6 |     1 | medium   |
