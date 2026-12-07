# core.voice.cue: saturation

Repeated blind reviews of the area `core.voice.cue` (4 files, 989 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (14.4%). The next defect should cost about $0.24. `skulkr scour report core.voice.cue` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.38 |    $0.03 |     2.8 |
|   2 | codex  |       12 |   3 |       14 |   5 |   9 |       14.7 |    0.7 |     4.7% | $0.51 |    $0.06 |     3.8 |
|   3 | codex  |       11 |   3 |       17 |   7 |   3 |       22.4 |    5.4 |    14.4% | $0.44 |    $0.08 |     3.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       17 |       22.4 |    5.4 |    14.4% |       – |
| all sources | Chao2     |         3 |       17 |        3.0 |    5.4 |    14.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                         | where                                                         | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------|---------------------------------------------------------------|------:|------:|----------|
| D1  | A bound cue accepts a target predicate in its type and then always rejects it                  | src/engine/voice/bind.ts:10 (Binding.cue)                     |     1 |     3 | medium   |
| D2  | The due heap retains replaced voices until their original fade would have ended                | src/engine/voice/due.ts:172 (DueQueue.prune)                  |     1 |     3 | medium   |
| D3  | Motion writes through a parked handle mutate the patch before its cue                          | src/engine/voice/handle.ts:269 (VoiceHandle.to, push, set)    |     1 |     3 | medium   |
| D4  | Reusing a handle options object changes history replay                                         | src/engine/voice/handle.ts:228 (VoiceHandle.fade, rise, seek) |     1 |     3 | medium   |
| D5  | An explicit infinite start can become the next sync's time                                     | src/engine/voice/cue.ts:91 (cue)                              |     1 |     2 | low      |
| D6  | A replacement can remove the previous voice before its own scheduled start                     | src/engine/voice/cue.ts:59 (cue)                              |     1 |     3 | medium   |
| D7  | A patch can pass kit validation on an inherited property and then crash constructing the voice | src/engine/voice/cue.ts:129 (fitsKit)                         |     1 |     2 | low      |
| D8  | An unsuccessful cue can reconfigure a spring already playing in another mix                    | src/engine/voice/cue.ts:227 (playable)                        |     1 |     1 | medium   |
| D9  | An owned cue enters live at the exact start of a backward-running owner clock                  | src/engine/voice/cue.ts:66 (cue)                              |     1 |     1 | medium   |
| D10 | A stagger callback can drop a binding and leave its in-flight cue playing                      | src/engine/voice/bind.ts:30 (bind)                            |     1 |     3 | medium   |
| D11 | A done motion handle can still read a value at an explicit time                                | src/engine/voice/handle.ts:288 (VoiceHandle.read)             |     1 |     3 | medium   |
| D12 | The due queue retains an entire retired batch after a mix settles.                             | src/engine/voice/due.ts:81 (DueQueue.takeEvery)               |     2 |     1 | medium   |
| D13 | Handle writes made from onWake replay out of order.                                            | src/engine/voice/handle.ts:146 (VoiceHandle.weight setter)    |     2 |     2 | medium   |
| D14 | A completed rate ramp keeps a frozen voice due on every frame.                                 | src/engine/voice/due.ts:221 (dueOf)                           |     2 |     1 | low      |
| D15 | A pending rate ramp reports NaN while its start anchor is unresolved.                          | src/engine/voice/handle.ts:160 (VoiceHandle.rate)             |     3 |     1 | medium   |
| D16 | Reusing a cue spec changes which new subjects an existing voice reaches.                       | src/engine/voice/cue.ts:31 (cue)                              |     3 |     1 | medium   |
| D17 | A blend can leave its first member running when a later member's anchor is refused.            | src/engine/voice/cue.ts:187 (checkPatch)                      |     3 |     1 | medium   |
