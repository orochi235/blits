# core.voice.cue: saturation

Repeated blind reviews of the area `core.voice.cue` (4 files, 989 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.16. `skulkr scour report core.voice.cue` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.38 |    $0.03 |     2.8 |
|   2 | codex  |       12 |   3 |       14 |   5 |   9 |       14.7 |    0.7 |     4.7% | $0.51 |    $0.06 |     3.8 |
|   3 | codex  |       11 |   3 |       17 |   7 |   3 |       22.4 |    5.4 |    14.4% | $0.44 |    $0.08 |     3.2 |
|   4 | codex  |        5 |   3 |       20 |  10 |   3 |       32.5 |   12.5 |    21.4% | $0.60 |    $0.10 |     2.9 |
|   5 | codex  |        8 |   5 |       25 |  14 |   4 |       44.6 |   19.6 |    26.1% | $0.68 |    $0.10 |     3.7 |
|   6 | codex  |        7 |   5 |       30 |  18 |   5 |       57.0 |   27.0 |    30.0% | $0.81 |    $0.11 |     9.8 |
|   7 | codex  |        7 |   5 |       35 |  22 |   6 |       69.6 |   34.6 |    33.1% | $0.70 |    $0.12 |     4.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |         7 |       35 |        7.0 |   34.6 |    33.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                      | where                                                         | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------|------:|------:|----------|
| D1  | A bound cue accepts a target predicate in its type and then always rejects it                                                               | src/engine/voice/bind.ts:10 (Binding.cue)                     |     1 |     5 | medium   |
| D2  | The due heap retains replaced voices until their original fade would have ended                                                             | src/engine/voice/due.ts:172 (DueQueue.prune)                  |     1 |     3 | medium   |
| D3  | Motion writes through a parked handle mutate the patch before its cue                                                                       | src/engine/voice/handle.ts:269 (VoiceHandle.to, push, set)    |     1 |     3 | medium   |
| D4  | Reusing a handle options object changes history replay                                                                                      | src/engine/voice/handle.ts:228 (VoiceHandle.fade, rise, seek) |     1 |     3 | medium   |
| D5  | An explicit infinite start can become the next sync's time                                                                                  | src/engine/voice/cue.ts:91 (cue)                              |     1 |     2 | low      |
| D6  | A replacement can remove the previous voice before its own scheduled start                                                                  | src/engine/voice/cue.ts:59 (cue)                              |     1 |     5 | medium   |
| D7  | A patch can pass kit validation on an inherited property and then crash constructing the voice                                              | src/engine/voice/cue.ts:129 (fitsKit)                         |     1 |     2 | low      |
| D8  | An unsuccessful cue can reconfigure a spring already playing in another mix                                                                 | src/engine/voice/cue.ts:227 (playable)                        |     1 |     1 | medium   |
| D9  | An owned cue enters live at the exact start of a backward-running owner clock                                                               | src/engine/voice/cue.ts:66 (cue)                              |     1 |     1 | medium   |
| D10 | A stagger callback can drop a binding and leave its in-flight cue playing                                                                   | src/engine/voice/bind.ts:30 (bind)                            |     1 |     5 | medium   |
| D11 | A done motion handle can still read a value at an explicit time                                                                             | src/engine/voice/handle.ts:288 (VoiceHandle.read)             |     1 |     3 | medium   |
| D12 | The due queue retains an entire retired batch after a mix settles.                                                                          | src/engine/voice/due.ts:81 (DueQueue.takeEvery)               |     2 |     1 | medium   |
| D13 | Handle writes made from onWake replay out of order.                                                                                         | src/engine/voice/handle.ts:146 (VoiceHandle.weight setter)    |     2 |     2 | medium   |
| D14 | A completed rate ramp keeps a frozen voice due on every frame.                                                                              | src/engine/voice/due.ts:221 (dueOf)                           |     2 |     2 | medium   |
| D15 | A pending rate ramp reports NaN while its start anchor is unresolved.                                                                       | src/engine/voice/handle.ts:160 (VoiceHandle.rate)             |     3 |     1 | medium   |
| D16 | Reusing a cue spec changes which new subjects an existing voice reaches.                                                                    | src/engine/voice/cue.ts:31 (cue)                              |     3 |     1 | medium   |
| D17 | A blend can leave its first member running when a later member's anchor is refused.                                                         | src/engine/voice/cue.ts:187 (checkPatch)                      |     3 |     2 | medium   |
| D18 | A replacing cue can remove its predecessor before the replacement's future start                                                            | src/engine/voice/replaces.ts:25 (checkReplaces)               |     – |     0 | medium   |
| D19 | Replaying a replacement in a projection writes into the live motion patch.                                                                  | src/engine/voice/replaces.ts:59 (replace)                     |     – |     0 | medium   |
| D20 | Nested keep initializers restore one another's state from a history store                                                                   | src/engine/voice/setting.ts:20 (keeping)                      |     – |     0 | medium   |
| D21 | Consuming restored keep state can mutate the history store's record.                                                                        | src/engine/voice/setting.ts:20 (keeping)                      |     – |     0 | medium   |
| D22 | Fixed-step elapsed and pass are computed from a clock that may not have been active                                                         | src/engine/voice/setting.ts:141 (VoiceSetting.settle)         |     – |     0 | medium   |
| D23 | Replaying a blend cue leaves its members out of state sharing                                                                               | src/engine/voice/cue.ts:306 (recue)                           |     4 |     1 | medium   |
| D24 | Replaying a backward-running owner's cue can strand its child that starts at zero                                                           | src/engine/voice/cue.ts:287 (startsAtCue)                     |     4 |     1 | low      |
| D25 | Seeking a child voice shifts the rewind boundary of an earlier rate change                                                                  | src/engine/voice/handle.ts:228 (VoiceHandle.seek)             |     4 |     1 | medium   |
| D26 | A replayed sleeping cue can stay pending forever                                                                                            | src/engine/voice/cue.ts:306 (recue)                           |     5 |     1 | medium   |
| D27 | A completed motion handle refuses reads that its patch can still answer                                                                     | src/engine/voice/handle.ts:324 (VoiceHandle.read)             |     5 |     1 | low      |
| D28 | Canceled future cues keep their voice graphs in the due heap until their old start time                                                     | src/engine/voice/due.ts:251 (popDue)                          |     5 |     1 | medium   |
| D29 | A motion ignores angle wrapping on a vector that has a component with no rest value                                                         | src/engine/voice/cue.ts:282 (motionChannel)                   |     5 |     1 | low      |
| D30 | A blend replayed after its members have retired loses its membership list                                                                   | src/engine/voice/cue.ts:306 (recue)                           |     5 |     1 | medium   |
| D31 | A second replacement that uses the same motion patch erases the velocity the first subject inherited                                        | src/engine/voice/replaces.ts:60 (replace)                     |     – |     0 | medium   |
| D32 | Replaying a replacement can inherit speed from a subject that has already faded out                                                         | src/engine/voice/replaces.ts:49 (replace)                     |     – |     0 | medium   |
| D33 | Replacing an owner's last child retires the owner before the new child can join                                                             | src/engine/voice/replaces.ts:68 (leave)                       |     – |     0 | medium   |
| D34 | A replacement leaves quiet owned voices that can reappear                                                                                   | src/engine/voice/replaces.ts:70 (leave)                       |     – |     0 | medium   |
| D35 | When a replacement samples a donor subject that has not been probed, a shared replacement motion patch never receives the borrowed velocity | src/engine/voice/replaces.ts:50 (replace)                     |     – |     0 | medium   |
| D36 | Restoring a kept value skips the initialization of other owners nested inside it                                                            | src/engine/voice/setting.ts:40 (keeping)                      |     – |     0 | medium   |
| D37 | The Setting elapsed contract documents a different fixed-step clock from the one settle uses                                                | src/engine/voice/setting.ts:139 (VoiceSetting.settle)         |     – |     0 | low      |
| D38 | A probe nested inside a patch's keep initializer switches the outer patch's keep to a different subject                                     | src/engine/voice/setting.ts:15 (keeping)                      |     – |     0 | medium   |
| D39 | After a seek undoes a binding's drop, the binding can no longer cut its voices                                                              | src/engine/voice/bind.ts:51 (bind)                            |     6 |     1 | medium   |
| D40 | A bound child kept under an owner can play again after the binding is dropped                                                               | src/engine/voice/bind.ts:63 (cut)                             |     6 |     1 | medium   |
| D41 | A failed span fit leaves a child that was already cued without a handle                                                                     | src/engine/voice/cue.ts:122 (cue)                             |     6 |     2 | medium   |
| D42 | A patch cannot declare fields that are read from a callable host                                                                            | src/engine/voice/cue.ts:256 (playable)                        |     6 |     1 | low      |
| D43 | The VoiceSpec type lets a subject list and a target predicate be combined                                                                   | src/engine/voice/cue.ts:140 (checkCue)                        |     6 |     1 | low      |
| D44 | A cut that throws during drop leaves the binding marked dropped, so the rest of its teardown never runs                                     | src/engine/voice/bind.ts:52 (bind.drop)                       |     7 |     1 | medium   |
| D45 | Wake listeners fired during drop can see a binding that is only partly torn down                                                            | src/engine/voice/bind.ts:53 (bind.drop)                       |     7 |     1 | medium   |
| D46 | A reduce callback that throws in popDue leaves every other voice due in that frame unprocessed                                              | src/engine/voice/due.ts:267 (popDue)                          |     7 |     1 | medium   |
| D47 | Cueing a tween shared between mixes on an angle mix rewrites the stretch of the same tween already running in a linear mix                  | src/engine/voice/cue.ts:293 (motionChannel)                   |     7 |     1 | medium   |
| D48 | Calling rise on a voice that was never faded turns off readback when the mix has no history                                                 | src/engine/voice/handle.ts:297 (VoiceHandle.rise)             |     7 |     1 | low      |
