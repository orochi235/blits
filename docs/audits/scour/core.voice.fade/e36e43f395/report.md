# core.voice.fade: saturation

Repeated blind reviews of the area `core.voice.fade` (4 files, 631 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.40. `skulkr ledger report core.voice.fade` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        6 |   6 |        6 |   6 |   0 |          – |      – |        – | $0.25 |    $0.04 |     1.8 |
|   2 | codex  |        9 |   6 |       12 |   9 |   3 |       18.8 |    6.8 |    36.0% | $0.34 |    $0.05 |     2.3 |
|   3 | codex  |        8 |   1 |       13 |   6 |   4 |       16.0 |    3.0 |    15.7% | $0.34 |    $0.07 |     2.6 |
|   4 | codex  |        7 |   6 |       19 |  12 |   4 |       32.5 |   13.5 |    33.9% | $0.74 |    $0.09 |     4.4 |
|   5 | codex  |        8 |   6 |       25 |  16 |   6 |       42.1 |   17.1 |    36.4% | $0.66 |    $0.09 |     3.7 |
|   6 | codex  |        8 |   3 |       28 |  16 |   8 |       41.3 |   13.3 |    30.3% | $0.61 |    $0.10 |     3.3 |
|   7 | codex  |        6 |   1 |       29 |  15 |   8 |       41.1 |   12.1 |    25.5% | $0.78 |    $0.13 |     4.5 |
|   8 | codex  |        9 |   2 |       31 |  15 |   8 |       43.3 |   12.3 |    22.8% | $0.61 |    $0.14 |     3.1 |
|   9 | codex  |        3 |   1 |       32 |  16 |   6 |       51.0 |   19.0 |    24.4% | $0.45 |    $0.15 |     4.9 |
|  10 | codex  |        4 |   1 |       33 |  17 |   6 |       54.7 |   21.7 |    25.4% | $0.58 |    $0.16 |     4.5 |
|  11 | codex  |        4 |   2 |       35 |  18 |   7 |       56.0 |   21.0 |    25.3% | $0.64 |    $0.17 |     3.6 |
|  12 | codex  |        4 |   2 |       37 |  20 |   6 |       67.6 |   30.6 |    27.1% | $0.74 |    $0.18 |     5.1 |
|  13 | codex  |        3 |   3 |       40 |  23 |   6 |       80.7 |   40.7 |    30.2% | $0.57 |    $0.18 |     3.3 |
|  14 | codex  |        6 |   5 |       45 |  27 |   7 |       93.4 |   48.4 |    32.9% | $0.71 |    $0.18 |     4.1 |
|  15 | codex  |        3 |   2 |       47 |  28 |   8 |       92.7 |   45.7 |    32.8% | $0.60 |    $0.18 |     3.5 |
|  16 | codex  |        2 |   0 |       47 |  28 |   6 |      108.3 |   61.3 |    32.4% | $0.47 |    $0.19 |     2.4 |
|  17 | codex  |        4 |   2 |       49 |  28 |   8 |       95.1 |   46.1 |    30.7% | $0.69 |    $0.20 |     3.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       12 |       24.8 |   12.8 |    39.5% |       – |
| all sources | Chao2     |        17 |       49 |       17.0 |   46.1 |    30.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                      | where                                                         | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------|------:|------:|----------|
| D1  | Dropping an unread subject loses its in-progress fade from history                                                                          | src/engine/voice/fade.ts:124 (leaveVoice)                     |     1 |     2 | medium   |
| D2  | Completing a scheduled fade and reversing it leaves automatic out marks disabled                                                            | src/engine/voice/fade.ts:327 (beginRise)                      |     1 |     3 | medium   |
| D3  | Reversing a fade during an unfinished rise jumps the weight                                                                                 | src/engine/voice/fade.ts:320 (beginRise)                      |     1 |     3 | medium   |
| D4  | A subject fade changes a voice that is already fading                                                                                       | src/engine/voice/fade.ts:30 (fadeVoice)                       |     1 |     2 | medium   |
| D5  | A replacing cue can remove its predecessor before the replacement's future start                                                            | src/engine/voice/replaces.ts:25 (checkReplaces)               |     1 |     3 | medium   |
| D6  | A subject fade queued before the first sync can stay pending forever                                                                        | src/engine/voice/fade.ts:47 (fadeSubject)                     |     1 |     1 | medium   |
| D7  | A future fade scheduled before a pending voice starts begins late.                                                                          | src/engine/voice/fade.ts:367 (fadeAt)                         |     2 |     2 | medium   |
| D8  | A NaN fade time silently disables the fade and blocks its anchor.                                                                           | src/engine/voice/fade.ts:367 (fadeAt)                         |     2 |     2 | medium   |
| D9  | Replaying a replacement in a projection writes into the live motion patch.                                                                  | src/engine/voice/replaces.ts:59 (replace)                     |     2 |     2 | medium   |
| D10 | Dropping a replaced subject leaves its borrowed velocity on the motion patch.                                                               | src/engine/voice/drop.ts:105 (releaseIn)                      |     2 |     1 | medium   |
| D11 | Cancelling a fade at rest leaves stale rested flags for the next fade.                                                                      | src/engine/voice/fade.ts:326 (beginRise)                      |     2 |     1 | medium   |
| D12 | A later projected drop can hide a pose from an earlier projection stage.                                                                    | src/engine/voice/drop.ts:26 (drop)                            |     2 |     1 | low      |
| D13 | Reading back a probed frame can show a subject fade that happened after the probe                                                           | src/engine/voice/fade.ts:139 (fadesAt)                        |     3 |     1 | medium   |
| D14 | A bound cue accepts a target predicate in its type and then always rejects it                                                               | src/engine/voice/bind.ts:10 (Binding.cue)                     |     – |     0 | medium   |
| D15 | A stagger callback can drop a binding and leave its in-flight cue playing                                                                   | src/engine/voice/bind.ts:30 (bind)                            |     – |     0 | medium   |
| D16 | A subject fade requested while the whole voice is fading is silently ignored                                                                | src/engine/voice/fade.ts:49 (fadeVoice)                       |     4 |     5 | medium   |
| D17 | A second replacement that uses the same motion patch erases the velocity the first subject inherited                                        | src/engine/voice/replaces.ts:60 (replace)                     |     4 |     5 | medium   |
| D18 | Replaying a replacement can inherit speed from a subject that has already faded out                                                         | src/engine/voice/replaces.ts:49 (replace)                     |     4 |     3 | medium   |
| D19 | A drop can relink a subject's old record through an onWake listener                                                                         | src/engine/voice/drop.ts:57 (drop)                            |     4 |     3 | medium   |
| D20 | Fading an unrelated subject can reset a different voice's spring                                                                            | src/engine/voice/fade.ts:127 (part)                           |     4 |     1 | medium   |
| D21 | Reversing a manual fade loses the voice's frozen state until the next sync                                                                  | src/engine/voice/fade.ts:402 (beginRise)                      |     4 |     1 | low      |
| D22 | Replacing an owner's last child retires the owner before the new child can join                                                             | src/engine/voice/replaces.ts:68 (leave)                       |     5 |     2 | medium   |
| D23 | A scheduled fade can retire a pending voice before the mix reaches the fade time                                                            | src/engine/voice/fade.ts:440 (fadeAt)                         |     5 |     3 | medium   |
| D24 | A replacement leaves quiet owned voices that can reappear                                                                                   | src/engine/voice/replaces.ts:70 (leave)                       |     5 |     4 | medium   |
| D25 | A backdated fade that has already completed can still be reversed before the next sync                                                      | src/engine/voice/fade.ts:292 (beginFade)                      |     5 |     1 | medium   |
| D26 | A drop keeps the patch state of the last probed subject                                                                                     | src/engine/voice/drop.ts:101 (dropIn)                         |     5 |     1 | low      |
| D27 | Fade options accept a deadline that can never take effect                                                                                   | src/engine/voice/fade.ts:51 (fadeVoice)                       |     5 |     3 | low      |
| D28 | Fading individual subjects leaves their records in the bound's read map                                                                     | src/engine/voice/fade.ts:230 (letGo)                          |     6 |     1 | medium   |
| D29 | Dropping or parting the last-read subject leaves its record and state attached to the voice                                                 | src/engine/voice/fade.ts:185 (unrecord)                       |     6 |     1 | low      |
| D30 | Dropping a subject can reset a motion that is now playing on a different mix                                                                | src/engine/voice/drop.ts:124 (releaseIn)                      |     6 |     1 | medium   |
| D31 | When a replacement samples a donor subject that has not been probed, a shared replacement motion patch never receives the borrowed velocity | src/engine/voice/replaces.ts:50 (replace)                     |     7 |     1 | medium   |
| D32 | A projected subject fade with jump-start easing keeps contributing weight after its end time                                                | src/engine/voice/fade.ts:104 (parting)                        |     8 |     1 | medium   |
| D33 | Subject fades keep subjects pending that an explicitly named voice can never reach, so they are retained indefinitely                       | src/engine/voice/fade.ts:61 (fadeSubject)                     |     8 |     1 | low      |
| D34 | Parting the last reached subject changes the voice's rest-fade controls without recording the change in history                             | src/engine/voice/fade.ts:245 (letGo)                          |     9 |     3 | medium   |
| D35 | A projected subject fade can release the real run of a parked motion                                                                        | src/engine/voice/fade.ts:500 (asks)                           |    10 |     1 | medium   |
| D36 | Rising a pending child at its start time while its owner runs backward starts the child early                                               | src/engine/voice/fade.ts:387 (beginRise)                      |    11 |     1 | low      |
| D37 | A fade at rest accepts a ramp length that never affects the fade                                                                            | src/engine/voice/fade.ts:279 (beginFade)                      |    11 |     1 | low      |
| D38 | Fading a cue created while the mix is asleep can keep it from ever starting                                                                 | src/engine/voice/fade.ts:289 (beginFade)                      |    12 |     1 | medium   |
| D39 | Projecting through a replacement cue ignores retargets of its patch made after the replacement                                              | src/engine/voice/replaces.ts:59 (replace)                     |    12 |     1 | medium   |
| D40 | Nested keep initializers restore one another's state from a history store                                                                   | src/engine/voice/setting.ts:20 (keeping)                      |     – |     0 | medium   |
| D41 | Consuming restored keep state can mutate the history store's record.                                                                        | src/engine/voice/setting.ts:20 (keeping)                      |     – |     0 | medium   |
| D42 | Fixed-step elapsed and pass are computed from a clock that may not have been active                                                         | src/engine/voice/setting.ts:141 (VoiceSetting.settle)         |     – |     0 | medium   |
| D43 | Restoring a kept value skips the initialization of other owners nested inside it                                                            | src/engine/voice/setting.ts:40 (keeping)                      |     – |     0 | medium   |
| D44 | The Setting elapsed contract documents a different fixed-step clock from the one settle uses                                                | src/engine/voice/setting.ts:139 (VoiceSetting.settle)         |     – |     0 | low      |
| D45 | A probe nested inside a patch's keep initializer switches the outer patch's keep to a different subject                                     | src/engine/voice/setting.ts:15 (keeping)                      |     – |     0 | medium   |
| D46 | A replacing cue can remove its predecessor before the replacement's future start                                                            | src/engine/voice/replaces.ts:25 (checkReplaces)               |     – |     0 | medium   |
| D47 | Replaying a replacement in a projection writes into the live motion patch.                                                                  | src/engine/voice/replaces.ts:59 (replace)                     |     – |     0 | medium   |
| D48 | A second replacement that uses the same motion patch erases the velocity the first subject inherited                                        | src/engine/voice/replaces.ts:60 (replace)                     |     – |     0 | medium   |
| D49 | Replaying a replacement can inherit speed from a subject that has already faded out                                                         | src/engine/voice/replaces.ts:49 (replace)                     |     – |     0 | medium   |
| D50 | Replacing an owner's last child retires the owner before the new child can join                                                             | src/engine/voice/replaces.ts:68 (leave)                       |     – |     0 | medium   |
| D51 | A replacement leaves quiet owned voices that can reappear                                                                                   | src/engine/voice/replaces.ts:70 (leave)                       |     – |     0 | medium   |
| D52 | When a replacement samples a donor subject that has not been probed, a shared replacement motion patch never receives the borrowed velocity | src/engine/voice/replaces.ts:50 (replace)                     |     – |     0 | medium   |
| D53 | Projecting through a replacement cue ignores retargets of its patch made after the replacement                                              | src/engine/voice/replaces.ts:59 (replace)                     |     – |     0 | medium   |
| D54 | Fading one voice can reset the spring another voice is still playing                                                                        | src/engine/voice/fade.ts:134 (part)                           |    13 |     3 | medium   |
| D55 | A blend selector's copied setting loses keep                                                                                                | src/engine/voice/sample-setting.ts:132 (SelectorSetting.keep) |    13 |     3 | medium   |
| D56 | A subject fade can erase the state a previously created projection needs                                                                    | src/engine/voice/fade.ts:248 (letGo)                          |    13 |     2 | medium   |
| D57 | A subject fade leaves a no-history voice eligible for reads that require an untouched handle                                                | src/engine/voice/fade.ts:45 (fadeVoice)                       |    14 |     2 | medium   |
| D58 | A pending voice can start at partial weight after its pre-start fade is canceled                                                            | src/engine/voice/fade.ts:456 (beginRise)                      |    14 |     1 | medium   |
| D59 | Fading a subject out of an earlier voice leaves its shared motion run behind                                                                | src/engine/voice/fade.ts:134 (part)                           |    14 |     1 | medium   |
| D60 | Fading a subject the voice's target rejects can erase another voice's active motion run                                                     | src/engine/voice/fade.ts:67 (fadeSubject)                     |    14 |     1 | medium   |
| D61 | Dropping the last stray subject can erase another subject's retained motion at retirement                                                   | src/engine/voice/drop.ts:88 (drop)                            |    14 |     1 | medium   |
| D62 | An immediate subject fade can leave the subject visible before a voice's scheduled start                                                    | src/engine/voice/fade.ts:79 (fadeSubject)                     |    15 |     1 | medium   |
| D63 | A long-lived voice retains every object subject it has finished fading out                                                                  | src/engine/voice/fade.ts:129 (part)                           |    15 |     1 | medium   |
| D64 | Fading a voice again during its rise can make it louder                                                                                     | src/engine/voice/fade.ts:301 (beginFade)                      |    17 |     1 | medium   |
| D65 | Replaying a drop can move its position removal to the wrong side of a frame read                                                            | src/engine/voice/drop.ts:54 (drop)                            |    17 |     1 | medium   |
