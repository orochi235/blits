# core.voice.handle: saturation

Repeated blind reviews of the area `core.voice.handle` (1 file, 344 lines) at the frozen commit
`36ab090338`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.30. `skulkr scour report core.voice.handle` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.24 |    $0.03 |     1.8 |
|   2 | codex  |        6 |   2 |        9 |   4 |   5 |        9.8 |    0.8 |     8.2% | $0.30 |    $0.06 |     1.9 |
|   3 | codex  |        4 |   0 |        9 |   4 |   0 |       13.0 |    4.0 |    15.8% | $0.22 |    $0.09 |     1.5 |
|   4 | codex  |        3 |   3 |       12 |   7 |   0 |       27.8 |   15.8 |    28.6% | $0.52 |    $0.11 |     2.8 |
|   5 | codex  |        4 |   3 |       15 |   9 |   1 |       29.4 |   14.4 |    32.8% | $0.44 |    $0.12 |     1.9 |
|   6 | codex  |        2 |   0 |       15 |   8 |   1 |       26.7 |   11.7 |    26.3% | $0.38 |    $0.14 |     1.7 |
|   7 | codex  |        3 |   1 |       16 |   8 |   2 |       29.7 |   13.7 |    23.1% | $0.43 |    $0.16 |     1.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |        8 |       12.7 |    4.7 |    30.4% |       – |
| all sources | Chao2     |        10 |       22 |        7.0 |   15.0 |    20.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                     | where                                                                                                                                                   | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Motion writes through a parked handle mutate the patch before its cue                                                      | src/engine/voice/handle.ts:269 (VoiceHandle.to, push, set)                                                                                              |     – |     0 | medium   |
| D2  | Reusing a handle options object changes history replay                                                                     | src/engine/voice/handle.ts:228 (VoiceHandle.fade, rise, seek)                                                                                           |     – |     0 | medium   |
| D3  | A done motion handle can still read a value at an explicit time                                                            | src/engine/voice/handle.ts:288 (VoiceHandle.read)                                                                                                       |     – |     0 | medium   |
| D4  | Handle writes made from onWake replay out of order.                                                                        | src/engine/voice/handle.ts:146 (VoiceHandle.weight setter)                                                                                              |     – |     0 | medium   |
| D5  | A pending rate ramp reports NaN while its start anchor is unresolved.                                                      | src/engine/voice/handle.ts:160 (VoiceHandle.rate)                                                                                                       |     – |     0 | medium   |
| D6  | Fading before a voice starts makes seek count time before the cue.                                                         | src/engine/voice/handle.ts:226 (VoiceHandle.seek)                                                                                                       |     1 |     3 | medium   |
| D7  | A rate ramp can run before a fading voice reaches its scheduled start.                                                     | src/engine/voice/handle.ts:188 (VoiceHandle.ramp)                                                                                                       |     1 |     3 | medium   |
| D8  | Handle option snapshots omit properties supplied by class getters.                                                         | src/engine/voice/handle.ts:249 (VoiceHandle.fade), src/engine/voice/handle.ts:264 (VoiceHandle.rise), src/engine/voice/handle.ts:220 (VoiceHandle.seek) |     1 |     3 | medium   |
| D9  | Rewriting a child's rate at its restored anchor can leave a stale rate change queued to overwrite the new rate.            | src/engine/voice/handle.ts:200 (VoiceHandle.ramp)                                                                                                       |     1 |     3 | medium   |
| D10 | A rejected fade or rise disables history-free readback.                                                                    | src/engine/voice/handle.ts:252 (VoiceHandle.fade), src/engine/voice/handle.ts:267 (VoiceHandle.rise)                                                    |     1 |     4 | medium   |
| D11 | A done handle reports a rate of zero after its voice is paged out.                                                         | src/engine/voice/handle.ts:170 (VoiceHandle.rate)                                                                                                       |     1 |     1 | low      |
| D12 | An explicit motion read can return a value for an excluded subject.                                                        | src/engine/voice/handle.ts:327 (VoiceHandle.read)                                                                                                       |     1 |     1 | low      |
| D13 | A child seek erases the previous clock segment when its owner rewinds.                                                     | src/engine/voice/handle.ts:229 (VoiceHandle.seek)                                                                                                       |     2 |     1 | medium   |
| D14 | An infinite handle weight turns a zero-weight subject into NaN.                                                            | src/engine/voice/handle.ts:63 (plainWeight), src/engine/voice/handle.ts:143 (VoiceHandle.weight)                                                        |     2 |     1 | low      |
| D15 | A child handle's elapsed reads a clock segment its owner has already rewound past                                          | src/engine/voice/handle.ts:184 (VoiceHandle.elapsed)                                                                                                    |     4 |     4 | medium   |
| D16 | A pending seek that asks to keep state still rebuilds that state when the voice starts                                     | src/engine/voice/handle.ts:243 (VoiceHandle.seek)                                                                                                       |     4 |     1 | medium   |
| D17 | Fade options accept scheduling fields that the chosen fade ignores without warning                                         | src/engine/voice/handle.ts:76 (fadeOptions)                                                                                                             |     4 |     2 | low      |
| D18 | A same-rate write pins a fitted child's rate, and the pin stays after the owner rewinds to before the write                | src/engine/voice/handle.ts:212 (VoiceHandle.ramp)                                                                                                       |     5 |     2 | medium   |
| D19 | When the tape replays two clock writes made while the voice slept, the first write's position is lost                      | src/engine/voice/handle.ts:216 (VoiceHandle.ramp), src/engine/voice/handle.ts:252 (VoiceHandle.seek)                                                    |     5 |     1 | medium   |
| D20 | Clock writes made to a fading child before it starts are overwritten by its old future clock segment                       | src/engine/voice/handle.ts:207 (VoiceHandle.ramp), src/engine/voice/handle.ts:243 (VoiceHandle.seek)                                                    |     5 |     1 | medium   |
| D21 | An owned seek made before a pending ramp's anchor is undone on the next frame, so the voice snaps back to its old position | src/engine/voice/handle.ts:249 (VoiceHandle.seek)                                                                                                       |     7 |     1 | medium   |
| D22 | Seeking a child voice shifts the rewind boundary of an earlier rate change                                                 | src/engine/voice/handle.ts:228 (VoiceHandle.seek)                                                                                                       |     – |     0 | medium   |
| D23 | A completed motion handle refuses reads that its patch can still answer                                                    | src/engine/voice/handle.ts:324 (VoiceHandle.read)                                                                                                       |     – |     0 | low      |
