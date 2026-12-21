# core.voice.due: saturation

Repeated blind reviews of the area `core.voice.due` (3 files, 815 lines) at the frozen commit
`8b5163cca3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.16. `skulkr scour report core.voice.due` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.29 |    $0.07 |     2.0 |
|   2 | codex  |        3 |   0 |        4 |   1 |   3 |        4.1 |    0.1 |     2.0% | $0.25 |    $0.14 |     1.4 |
|   3 | codex  |        4 |   2 |        6 |   3 |   1 |        7.0 |    1.0 |    20.5% | $0.40 |    $0.16 |     2.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        10 |       27 |       67.6 |   40.6 |    46.5% |       – |
| all sources | Chao2     |        10 |       27 |        3.0 |   40.6 |    46.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                     | where                                           | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------|------:|------:|----------|
| D1  | The due heap retains replaced voices until their original fade would have ended                                            | src/engine/voice/due.ts:172 (DueQueue.prune)    |     – |     0 | medium   |
| D2  | An explicit infinite start can become the next sync's time                                                                 | src/engine/voice/cue.ts:91 (cue)                |     – |     0 | low      |
| D3  | A replacement can remove the previous voice before its own scheduled start                                                 | src/engine/voice/cue.ts:59 (cue)                |     – |     0 | medium   |
| D4  | A patch can pass kit validation on an inherited property and then crash constructing the voice                             | src/engine/voice/cue.ts:129 (fitsKit)           |     – |     0 | low      |
| D5  | An unsuccessful cue can reconfigure a spring already playing in another mix                                                | src/engine/voice/cue.ts:227 (playable)          |     – |     0 | medium   |
| D6  | An owned cue enters live at the exact start of a backward-running owner clock                                              | src/engine/voice/cue.ts:66 (cue)                |     – |     0 | medium   |
| D7  | The due queue retains an entire retired batch after a mix settles.                                                         | src/engine/voice/due.ts:81 (DueQueue.takeEvery) |     – |     0 | medium   |
| D8  | A completed rate ramp keeps a frozen voice due on every frame.                                                             | src/engine/voice/due.ts:221 (dueOf)             |     – |     0 | medium   |
| D9  | Reusing a cue spec changes which new subjects an existing voice reaches.                                                   | src/engine/voice/cue.ts:31 (cue)                |     – |     0 | medium   |
| D10 | A blend can leave its first member running when a later member's anchor is refused.                                        | src/engine/voice/cue.ts:187 (checkPatch)        |     – |     0 | medium   |
| D11 | Replaying a blend cue leaves its members out of state sharing                                                              | src/engine/voice/cue.ts:306 (recue)             |     – |     0 | medium   |
| D12 | Replaying a backward-running owner's cue can strand its child that starts at zero                                          | src/engine/voice/cue.ts:287 (startsAtCue)       |     – |     0 | low      |
| D13 | A replayed sleeping cue can stay pending forever                                                                           | src/engine/voice/cue.ts:306 (recue)             |     – |     0 | medium   |
| D14 | Canceled future cues keep their voice graphs in the due heap until their old start time                                    | src/engine/voice/due.ts:251 (popDue)            |     – |     0 | medium   |
| D15 | A motion ignores angle wrapping on a vector that has a component with no rest value                                        | src/engine/voice/cue.ts:282 (motionChannel)     |     – |     0 | low      |
| D16 | A blend replayed after its members have retired loses its membership list                                                  | src/engine/voice/cue.ts:306 (recue)             |     – |     0 | medium   |
| D17 | A failed span fit leaves a child that was already cued without a handle                                                    | src/engine/voice/cue.ts:122 (cue)               |     – |     0 | medium   |
| D18 | A patch cannot declare fields that are read from a callable host                                                           | src/engine/voice/cue.ts:256 (playable)          |     – |     0 | low      |
| D19 | The VoiceSpec type lets a subject list and a target predicate be combined                                                  | src/engine/voice/cue.ts:140 (checkCue)          |     – |     0 | low      |
| D20 | A reduce callback that throws in popDue leaves every other voice due in that frame unprocessed                             | src/engine/voice/due.ts:267 (popDue)            |     – |     0 | medium   |
| D21 | Cueing a tween shared between mixes on an angle mix rewrites the stretch of the same tween already running in a linear mix | src/engine/voice/cue.ts:293 (motionChannel)     |     – |     0 | medium   |
| D22 | A refused cue can change the interpolation of an already cued motion                                                       | src/engine/voice/cue.ts:102 (cue)               |     1 |     2 | medium   |
| D23 | A paused voice placed past its completion edge never completes on the live queue                                           | src/engine/voice/due.ts:262 (dueOf)             |     1 |     3 | medium   |
| D24 | A replacement can remove its predecessor before the replacement is allowed to start                                        | src/engine/voice/cue.ts:66 (cue)                |     1 |     3 | medium   |
| D25 | An out-only anchor bypasses the documented replacement restriction                                                         | src/engine/voice/cue.ts:66 (cue)                |     1 |     1 | low      |
| D26 | A replayed cue shares its spatial bound with the live voice during projection.                                             | src/engine/voice/cue.ts:346 (aheadOf)           |     3 |     1 | medium   |
| D27 | A failed cue can leave a GPU timing buffer attached to an unreachable voice.                                               | src/engine/voice/cue.ts:91 (cue)                |     3 |     1 | medium   |
