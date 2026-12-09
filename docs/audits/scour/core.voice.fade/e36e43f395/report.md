# core.voice.fade: saturation

Repeated blind reviews of the area `core.voice.fade` (3 files, 631 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.30. `skulkr scour report core.voice.fade` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        6 |   6 |        6 |   6 |   0 |          – |      – |        – | $0.25 |    $0.04 |     1.8 |
|   2 | codex  |        9 |   6 |       12 |   9 |   3 |       18.8 |    6.8 |    36.0% | $0.34 |    $0.05 |     2.3 |
|   3 | codex  |        8 |   1 |       13 |   6 |   4 |       16.0 |    3.0 |    15.7% | $0.34 |    $0.07 |     2.6 |
|   4 | codex  |        7 |   6 |       19 |  11 |   5 |       28.1 |    9.1 |    28.1% | $0.74 |    $0.09 |     4.4 |
|   5 | codex  |        8 |   6 |       25 |  15 |   7 |       37.9 |   12.9 |    32.0% | $0.66 |    $0.09 |     3.7 |
|   6 | codex  |        8 |   3 |       28 |  15 |   9 |       38.4 |   10.4 |    26.3% | $0.61 |    $0.10 |     3.3 |
|   7 | codex  |        6 |   1 |       29 |  14 |   9 |       38.3 |    9.3 |    22.2% | $0.78 |    $0.13 |     4.5 |
|   8 | codex  |        9 |   2 |       31 |  14 |   8 |       41.7 |   10.7 |    19.7% | $0.61 |    $0.14 |     3.1 |
|   9 | codex  |        3 |   1 |       32 |  15 |   6 |       48.7 |   16.7 |    21.3% | $0.45 |    $0.15 |     4.9 |
|  10 | codex  |        4 |   1 |       33 |  15 |   7 |       47.5 |   14.5 |    20.0% | $0.58 |    $0.16 |     4.5 |
|  11 | codex  |        4 |   2 |       35 |  16 |   8 |       49.5 |   14.5 |    20.2% | $0.64 |    $0.17 |     3.6 |
|  12 | codex  |        4 |   2 |       37 |  18 |   7 |       58.2 |   21.2 |    22.1% | $0.74 |    $0.18 |     5.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |        12 |       37 |       12.0 |   21.2 |    22.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                      | where                                           | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------|------:|------:|----------|
| D1  | Dropping an unread subject loses its in-progress fade from history                                                                          | src/engine/voice/fade.ts:124 (leaveVoice)       |     1 |     2 | medium   |
| D2  | Completing a scheduled fade and reversing it leaves automatic out marks disabled                                                            | src/engine/voice/fade.ts:327 (beginRise)        |     1 |     3 | medium   |
| D3  | Reversing a fade during an unfinished rise jumps the weight                                                                                 | src/engine/voice/fade.ts:320 (beginRise)        |     1 |     5 | medium   |
| D4  | A subject fade changes a voice that is already fading                                                                                       | src/engine/voice/fade.ts:30 (fadeVoice)         |     1 |     2 | medium   |
| D5  | A replacing cue can remove its predecessor before the replacement's future start                                                            | src/engine/voice/replaces.ts:25 (checkReplaces) |     1 |     3 | medium   |
| D6  | A subject fade queued before the first sync can stay pending forever                                                                        | src/engine/voice/fade.ts:47 (fadeSubject)       |     1 |     1 | medium   |
| D7  | A future fade scheduled before a pending voice starts begins late.                                                                          | src/engine/voice/fade.ts:367 (fadeAt)           |     2 |     2 | medium   |
| D8  | A NaN fade time silently disables the fade and blocks its anchor.                                                                           | src/engine/voice/fade.ts:367 (fadeAt)           |     2 |     2 | medium   |
| D9  | Replaying a replacement in a projection writes into the live motion patch.                                                                  | src/engine/voice/replaces.ts:59 (replace)       |     2 |     2 | medium   |
| D10 | Dropping a replaced subject leaves its borrowed velocity on the motion patch.                                                               | src/engine/voice/drop.ts:105 (releaseIn)        |     2 |     1 | medium   |
| D11 | Cancelling a fade at rest leaves stale rested flags for the next fade.                                                                      | src/engine/voice/fade.ts:326 (beginRise)        |     2 |     4 | medium   |
| D12 | A later projected drop can hide a pose from an earlier projection stage.                                                                    | src/engine/voice/drop.ts:26 (drop)              |     2 |     1 | low      |
| D13 | Reading back a probed frame can show a subject fade that happened after the probe                                                           | src/engine/voice/fade.ts:139 (fadesAt)          |     3 |     1 | medium   |
| D14 | A bound cue accepts a target predicate in its type and then always rejects it                                                               | src/engine/voice/bind.ts:10 (Binding.cue)       |     – |     0 | medium   |
| D15 | A stagger callback can drop a binding and leave its in-flight cue playing                                                                   | src/engine/voice/bind.ts:30 (bind)              |     – |     0 | medium   |
| D16 | A subject fade requested while the whole voice is fading is silently ignored                                                                | src/engine/voice/fade.ts:49 (fadeVoice)         |     4 |     5 | medium   |
| D17 | A second replacement that uses the same motion patch erases the velocity the first subject inherited                                        | src/engine/voice/replaces.ts:60 (replace)       |     4 |     5 | medium   |
| D18 | Replaying a replacement can inherit speed from a subject that has already faded out                                                         | src/engine/voice/replaces.ts:49 (replace)       |     4 |     3 | medium   |
| D19 | A drop can relink a subject's old record through an onWake listener                                                                         | src/engine/voice/drop.ts:57 (drop)              |     4 |     3 | medium   |
| D20 | Fading an unrelated subject can reset a different voice's spring                                                                            | src/engine/voice/fade.ts:127 (part)             |     4 |     2 | medium   |
| D21 | Reversing a manual fade loses the voice's frozen state until the next sync                                                                  | src/engine/voice/fade.ts:402 (beginRise)        |     4 |     1 | low      |
| D22 | Replacing an owner's last child retires the owner before the new child can join                                                             | src/engine/voice/replaces.ts:68 (leave)         |     5 |     2 | medium   |
| D23 | A scheduled fade can retire a pending voice before the mix reaches the fade time                                                            | src/engine/voice/fade.ts:440 (fadeAt)           |     5 |     3 | medium   |
| D24 | A replacement leaves quiet owned voices that can reappear                                                                                   | src/engine/voice/replaces.ts:70 (leave)         |     5 |     4 | medium   |
| D25 | A backdated fade that has already completed can still be reversed before the next sync                                                      | src/engine/voice/fade.ts:292 (beginFade)        |     5 |     1 | medium   |
| D26 | A drop keeps the patch state of the last probed subject                                                                                     | src/engine/voice/drop.ts:101 (dropIn)           |     5 |     1 | low      |
| D27 | Fade options accept a deadline that can never take effect                                                                                   | src/engine/voice/fade.ts:51 (fadeVoice)         |     5 |     3 | low      |
| D28 | Fading individual subjects leaves their records in the bound's read map                                                                     | src/engine/voice/fade.ts:230 (letGo)            |     6 |     1 | medium   |
| D29 | Dropping or parting the last-read subject leaves its record and state attached to the voice                                                 | src/engine/voice/fade.ts:185 (unrecord)         |     6 |     1 | low      |
| D30 | Dropping a subject can reset a motion that is now playing on a different mix                                                                | src/engine/voice/drop.ts:124 (releaseIn)        |     6 |     1 | medium   |
| D31 | When a replacement samples a donor subject that has not been probed, a shared replacement motion patch never receives the borrowed velocity | src/engine/voice/replaces.ts:50 (replace)       |     7 |     1 | medium   |
| D32 | A projected subject fade with jump-start easing keeps contributing weight after its end time                                                | src/engine/voice/fade.ts:104 (parting)          |     8 |     1 | medium   |
| D33 | Subject fades keep subjects pending that an explicitly named voice can never reach, so they are retained indefinitely                       | src/engine/voice/fade.ts:61 (fadeSubject)       |     8 |     1 | low      |
| D34 | Parting the last reached subject changes the voice's rest-fade controls without recording the change in history                             | src/engine/voice/fade.ts:245 (letGo)            |     9 |     3 | medium   |
| D35 | A projected subject fade can release the real run of a parked motion                                                                        | src/engine/voice/fade.ts:500 (asks)             |    10 |     1 | medium   |
| D36 | Rising a pending child at its start time while its owner runs backward starts the child early                                               | src/engine/voice/fade.ts:387 (beginRise)        |    11 |     1 | low      |
| D37 | A fade at rest accepts a ramp length that never affects the fade                                                                            | src/engine/voice/fade.ts:279 (beginFade)        |    11 |     1 | low      |
| D38 | Fading a cue created while the mix is asleep can keep it from ever starting                                                                 | src/engine/voice/fade.ts:289 (beginFade)        |    12 |     1 | medium   |
| D39 | Projecting through a replacement cue ignores retargets of its patch made after the replacement                                              | src/engine/voice/replaces.ts:59 (replace)       |    12 |     1 | medium   |
