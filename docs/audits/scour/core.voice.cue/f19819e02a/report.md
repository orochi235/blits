# core.voice.cue: saturation

Repeated blind reviews of the area `core.voice.cue` (4 files, 986 lines) at the frozen commit
`f19819e02a`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Stopped: D38 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.29. `skulkr scour report core.voice.cue` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.39 |    $0.08 |     2.2 |
|   2 | codex  |        4 |   2 |        7 |   5 |   2 |       10.1 |    3.1 |    30.9% | $0.25 |    $0.09 |     1.2 |
|   3 | codex  |        3 |   1 |        8 |   5 |   2 |       12.2 |    4.2 |    29.8% | $0.36 |    $0.13 |     2.0 |
|   4 | codex  |        6 |   1 |        9 |   3 |   4 |        9.8 |    0.8 |     8.8% | $0.42 |    $0.16 |     2.3 |
|   5 | codex  |        6 |   2 |       11 |   4 |   4 |       12.6 |    1.6 |    11.1% | $0.47 |    $0.17 |     2.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        17 |       11 |       12.9 |    1.9 |    14.8% |       – |
| all sources | Chao2     |        17 |       11 |        5.0 |    1.9 |    14.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                      | where                                                       | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------|------:|------:|----------|
| D1  | A replacing cue can remove its predecessor before the replacement's future start                                                            | src/engine/voice/replaces.ts:25 (checkReplaces)             |     – |     0 | medium   |
| D2  | Replaying a replacement in a projection writes into the live motion patch.                                                                  | src/engine/voice/replaces.ts:59 (replace)                   |     – |     0 | medium   |
| D3  | A second replacement that uses the same motion patch erases the velocity the first subject inherited                                        | src/engine/voice/replaces.ts:60 (replace)                   |     – |     0 | medium   |
| D4  | Replaying a replacement can inherit speed from a subject that has already faded out                                                         | src/engine/voice/replaces.ts:49 (replace)                   |     – |     0 | medium   |
| D5  | Replacing an owner's last child retires the owner before the new child can join                                                             | src/engine/voice/replaces.ts:68 (leave)                     |     – |     0 | medium   |
| D6  | A replacement leaves quiet owned voices that can reappear                                                                                   | src/engine/voice/replaces.ts:70 (leave)                     |     – |     0 | medium   |
| D7  | When a replacement samples a donor subject that has not been probed, a shared replacement motion patch never receives the borrowed velocity | src/engine/voice/replaces.ts:50 (replace)                   |     – |     0 | medium   |
| D8  | Projecting through a replacement cue ignores retargets of its patch made after the replacement                                              | src/engine/voice/replaces.ts:59 (replace)                   |     – |     0 | medium   |
| D9  | An explicit infinite start can become the next sync's time                                                                                  | src/engine/voice/cue.ts:91 (cue)                            |     – |     0 | low      |
| D10 | A replacement can remove the previous voice before its own scheduled start                                                                  | src/engine/voice/cue.ts:59 (cue)                            |     – |     0 | medium   |
| D11 | A patch can pass kit validation on an inherited property and then crash constructing the voice                                              | src/engine/voice/cue.ts:129 (fitsKit)                       |     – |     0 | low      |
| D12 | An unsuccessful cue can reconfigure a spring already playing in another mix                                                                 | src/engine/voice/cue.ts:227 (playable)                      |     – |     0 | medium   |
| D13 | An owned cue enters live at the exact start of a backward-running owner clock                                                               | src/engine/voice/cue.ts:66 (cue)                            |     – |     0 | medium   |
| D14 | Reusing a cue spec changes which new subjects an existing voice reaches.                                                                    | src/engine/voice/cue.ts:31 (cue)                            |     – |     0 | medium   |
| D15 | A blend can leave its first member running when a later member's anchor is refused.                                                         | src/engine/voice/cue.ts:187 (checkPatch)                    |     – |     0 | medium   |
| D16 | Replaying a blend cue leaves its members out of state sharing                                                                               | src/engine/voice/cue.ts:306 (recue)                         |     – |     0 | medium   |
| D17 | Replaying a backward-running owner's cue can strand its child that starts at zero                                                           | src/engine/voice/cue.ts:287 (startsAtCue)                   |     – |     0 | low      |
| D18 | A replayed sleeping cue can stay pending forever                                                                                            | src/engine/voice/cue.ts:306 (recue)                         |     – |     0 | medium   |
| D19 | A motion ignores angle wrapping on a vector that has a component with no rest value                                                         | src/engine/voice/cue.ts:282 (motionChannel)                 |     – |     0 | low      |
| D20 | A blend replayed after its members have retired loses its membership list                                                                   | src/engine/voice/cue.ts:306 (recue)                         |     – |     0 | medium   |
| D21 | A failed span fit leaves a child that was already cued without a handle                                                                     | src/engine/voice/cue.ts:122 (cue)                           |     – |     0 | medium   |
| D22 | A patch cannot declare fields that are read from a callable host                                                                            | src/engine/voice/cue.ts:256 (playable)                      |     – |     0 | low      |
| D23 | The VoiceSpec type lets a subject list and a target predicate be combined                                                                   | src/engine/voice/cue.ts:140 (checkCue)                      |     – |     0 | low      |
| D24 | Cueing a tween shared between mixes on an angle mix rewrites the stretch of the same tween already running in a linear mix                  | src/engine/voice/cue.ts:293 (motionChannel)                 |     – |     0 | medium   |
| D25 | A refused cue can change the interpolation of an already cued motion                                                                        | src/engine/voice/cue.ts:102 (cue)                           |     – |     0 | medium   |
| D26 | A replacement can remove its predecessor before the replacement is allowed to start                                                         | src/engine/voice/cue.ts:66 (cue)                            |     – |     0 | medium   |
| D27 | An out-only anchor bypasses the documented replacement restriction                                                                          | src/engine/voice/cue.ts:66 (cue)                            |     – |     0 | low      |
| D28 | A replayed cue shares its spatial bound with the live voice during projection.                                                              | src/engine/voice/cue.ts:346 (aheadOf)                       |     – |     0 | medium   |
| D29 | A failed cue can leave a GPU timing buffer attached to an unreachable voice.                                                                | src/engine/voice/cue.ts:91 (cue)                            |     – |     0 | medium   |
| D30 | A stagger error can leave a partial blend or arc playing without handles                                                                    | src/engine/voice/cue.ts:76 (cue)                            |     – |     0 | medium   |
| D31 | Cueing a shared tween on an angle channel changes an earlier linear cue of the same tween before its first probe                            | src/engine/voice/cue.ts:317 (motionChannel)                 |     – |     0 | medium   |
| D32 | A motion cued on a numeric channel with no rest value keeps the angle arithmetic of the kit it was previously cued on                       | src/engine/voice/cue.ts:308 (motionChannel)                 |     – |     0 | medium   |
| D33 | An anchored cue can remain in the mix after a span fit rejects it                                                                           | src/engine/voice/cue.ts:454 (enter)                         |     – |     0 | medium   |
| D34 | A patch declaring a string host's length cannot be cued                                                                                     | src/engine/voice/cue.ts:255 (hostLacks)                     |     – |     0 | low      |
| D35 | A replacement is refused at a backward-running owner's zero-time cue even when the child starts there                                       | src/engine/voice/cue.ts:70 (cue)                            |     – |     0 | medium   |
| D36 | A span fit that throws on the second blend member leaves the first member playing                                                           | src/engine/voice/cue.ts:111 (cue)                           |     – |     0 | medium   |
| D37 | Projecting across a parked cue asks again for an already recorded stagger                                                                   | src/engine/voice/cue.ts:351 (aheadOf)                       |     – |     0 | medium   |
| D38 | Replacing a span child can throw after removing it and installing the new motion's loan                                                     | src/engine/voice/cue.ts:216 (take)                          |     1 |     5 | high     |
| D39 | A copied setting loses shared state between keep owners                                                                                     | src/engine/voice/sample-setting.ts:39 (keepAside)           |     1 |     4 | medium   |
| D40 | Spreading a blend selector's setting drops its frame gap                                                                                    | src/engine/voice/sample-setting.ts:102 (SelectorSetting.dt) |     1 |     2 | low      |
| D41 | Replacement velocity callbacks can change the mix during cue preflight                                                                      | src/engine/voice/replaces.ts:89 (takeover)                  |     1 |     1 | high     |
| D42 | Replaying an arc reads later replacement velocities after earlier donors have left                                                          | src/engine/voice/cue.ts:550 (recue)                         |     1 |     2 | medium   |
| D43 | Two arc parts sharing a fresh spring overwrite each other's replacement loan                                                                | src/engine/voice/replaces.ts:121 (replace)                  |     2 |     1 | medium   |
| D44 | Arc initialization samples the reduced-motion callback outside the cue's held setting                                                       | src/engine/voice/cue.ts:186 (make)                          |     2 |     2 | low      |
| D45 | Tape replay presents a together-span fit with a partial blend                                                                               | src/engine/voice/cue.ts:364 (recordCue)                     |     3 |     3 | medium   |
| D46 | Replacement drops initial velocity from a just-cued child                                                                                   | src/engine/voice/replaces.ts:89 (takeover)                  |     4 |     2 | medium   |
| D47 | A child cued on a sleeping mix spends its animation before the wake frame                                                                   | src/engine/voice/cue.ts:330 (cueStart)                      |     5 |     1 | medium   |
| D48 | Cue replay uses the last kit's arithmetic for a motion that was rebound to another kit                                                      | src/engine/voice/cue.ts:550 (recue)                         |     5 |     1 | medium   |
