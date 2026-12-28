# apps.playground.app.docs: saturation

Repeated blind reviews of the area `apps.playground.app.docs` (7 files, 869 lines) at the frozen commit
`5575e83b7b`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D25 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.32. `skulkr ledger report apps.playground.app.docs` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |   7 |       10 |  10 |   0 |          – |      – |        – | $0.37 |    $0.04 |     2.5 |
|   2 | codex  |       10 |   2 |       12 |   4 |   8 |       12.5 |    0.5 |     4.0% | $0.26 |    $0.05 |     2.1 |
|   3 | codex  |        8 |   3 |       15 |   7 |   3 |       20.4 |    5.4 |    17.5% | $0.36 |    $0.07 |     2.8 |
|   4 | codex  |       10 |   3 |       18 |   8 |   4 |       24.0 |    6.0 |    15.8% | $0.37 |    $0.08 |     3.0 |
|   5 | codex  |       11 |   2 |       21 |   8 |   7 |       24.7 |    3.7 |    11.4% | $0.36 |    $0.08 |     2.8 |
|   6 | codex  |        7 |   7 |       28 |  15 |   7 |       41.4 |   13.4 |    22.6% | $0.27 |    $0.07 |     1.9 |
|   7 | codex  |        9 |   4 |       32 |  14 |  12 |       39.0 |    7.0 |    16.8% | $0.33 |    $0.07 |     2.4 |
|   8 | codex  |        7 |   0 |       32 |  12 |   9 |       39.0 |    7.0 |    13.7% | $0.27 |    $0.08 |     1.9 |
|   9 | codex  |        8 |   2 |       34 |  13 |  10 |       41.5 |    7.5 |    13.6% | $0.30 |    $0.08 |     2.1 |
|  10 | codex  |        5 |   0 |       34 |  11 |  12 |       38.5 |    4.5 |    10.4% | $0.35 |    $0.10 |     2.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       13 |       13.7 |    0.7 |     4.5% |       – |
| all sources | Chao2     |        11 |       34 |       10.0 |    3.5 |     8.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                  | where                                                      | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------|------------------------------------------------------------|------:|------:|----------|
| D1  | Live aiming reads authored levels after the user has moved the live sliders                             | apps/playground/src/app/AimField.tsx:58 (AimField)         |     1 |     5 | medium   |
| D2  | Losing the picked subject silently turns a subject-only fade into a whole-voice fade                    | apps/playground/src/app/FadeControls.tsx:116 (fadeOptions) |     1 |     5 | medium   |
| D3  | Live rate controls block backward playback for owners and running spans                                 | apps/playground/src/app/LivePanel.tsx:68 (LivePanel)       |     5 |     1 | medium   |
| D4  | Explicit zero mute duration falls back to each voice's configured fade                                  | apps/playground/src/app/LiveMix.tsx:31 (LiveMix)           |     1 |     5 | medium   |
| D5  | Resuming within one frame of the end jumps to the beginning                                             | apps/playground/src/app/usePlayback.ts:44 (play)           |     1 |     5 | medium   |
| D6  | The global Space shortcut cancels focused buttons                                                       | apps/playground/src/app/usePlayback.ts:60 (key)            |     1 |     2 | medium   |
| D7  | Rejected live aim values still activate the live-change badge                                           | apps/playground/src/app/AimField.tsx:59 (AimField)         |     1 |     3 | low      |
| D8  | Group seek readout can show a solo's stronger guarantee                                                 | apps/playground/src/app/LivePanel.tsx:101 (LivePanel)      |     1 |     2 | medium   |
| D9  | The seek-mode badge promises replay when a backward scrub can rebuild                                   | apps/playground/src/app/Transport.tsx:117 (Transport)      |     1 |     2 | low      |
| D10 | Playback keeps syncing an unfocused playground                                                          | apps/playground/src/app/usePlayback.ts:23 (usePlayback)    |     1 |     4 | medium   |
| D11 | An external seek to the endpoint suppresses looping for only one frame                                  | apps/playground/src/app/usePlayback.ts:27 (usePlayback)    |     1 |     1 | medium   |
| D12 | Finishing non-looping playback can erase live edits                                                     | apps/playground/src/app/usePlayback.ts:29 (usePlayback)    |     2 |     1 | medium   |
| D13 | Rise is offered as a reversal for a picked-subject fade                                                 | apps/playground/src/app/FadeControls.tsx:96 (fadeNodes)    |     2 |     2 | low      |
| D14 | Fade duration and deadline cannot be switched back to auto                                              | apps/playground/src/app/FadeControls.tsx:42 (fadeNodes)    |     3 |     2 | medium   |
| D15 | A sparse target bypasses validation and sends an undefined coordinate                                   | apps/playground/src/app/AimField.tsx:44 (aimOf)            |     3 |     1 | low      |
| D16 | Modulo-based score looping loses elapsed time across multiple laps                                      | apps/playground/src/app/usePlayback.ts:34 (usePlayback)    |     3 |     2 | medium   |
| D17 | The live motion inputs suggest invalid expressions for scalar and color voices                          | apps/playground/src/app/AimField.tsx:73 (AimField)         |     4 |     1 | low      |
| D18 | Immediate live voice changes leave the paused stage showing the old pose                                | apps/playground/src/app/LivePanel.tsx:63 (LivePanel)       |     4 |     2 | medium   |
| D19 | A very small fixed step can hang the playground on a built-in preset                                    | apps/playground/src/app/MixPanel.tsx:76 (MixPanel)         |     4 |     1 | low      |
| D20 | Toggling mix timing options off and on discards their configured values                                 | apps/playground/src/app/MixPanel.tsx:75 (MixPanel)         |     5 |     1 | low      |
| D21 | Live rate inputs lose focus when a running ramp changes the displayed rate                              | apps/playground/src/app/LivePanel.tsx:71 (LivePanel)       |     5 |     1 | medium   |
| D22 | Fold state retains IDs from every composition opened                                                    | apps/playground/src/app/useScore.ts:16 (useScore)          |     – |     0 | low      |
| D23 | The score preview creates an unnamed mix                                                                | apps/playground/src/app/useScore.ts:17 (useScore)          |     – |     0 | low      |
| D24 | Clicking "push again" with a pending expression edit can push twice                                     | apps/playground/src/app/AimField.tsx:77 (AimField)         |     6 |     4 | medium   |
| D25 | At-rest fade displays an editable duration that the fade never uses                                     | apps/playground/src/app/FadeControls.tsx:43 (fadeNodes)    |     6 |     5 | medium   |
| D26 | A failed seek's doubt survives replacement of the handle                                                | apps/playground/src/app/LivePanel.tsx:110 (LivePanel)      |     6 |     2 | low      |
| D27 | A newly opened score inherits the previous score's timing settings                                      | apps/playground/src/app/MixPanel.tsx:63 (MixPanel)         |     6 |     5 | medium   |
| D28 | Blank "over" says mute is immediate even for a voice with a fade-out                                    | apps/playground/src/app/LiveMix.tsx:29 (LiveMix)           |     6 |     4 | low      |
| D29 | The frame buttons move by a fixed time instead of the displayed transport frame                         | apps/playground/src/app/Transport.tsx:79 (Transport)       |     6 |     2 | medium   |
| D30 | The fade rows request generated documentation under keys the generator does not produce                 | apps/playground/src/app/FadeControls.tsx:24 (described)    |     6 |     5 | low      |
| D31 | Live retarget sends the final subject's coordinates to every subject when an expression reuses an array | apps/playground/src/app/AimField.tsx:35 (aimOf)            |     7 |     1 | medium   |
| D32 | The mix panel silently raises a valid sub-millisecond fixed step to 1 ms                                | apps/playground/src/app/MixPanel.tsx:86 (MixPanel)         |     7 |     2 | low      |
| D33 | The live-controls README says group rates cannot go backward                                            | apps/playground/src/app/LivePanel.tsx:67 (LivePanel)       |     7 |     1 | low      |
| D34 | Scrubbing before a live change leaves the status saying it is in force                                  | apps/playground/src/app/Transport.tsx:136 (Transport)      |     7 |     1 | low      |
| D35 | A live aim using around returns zero for every subject unless the composition already uses around       | apps/playground/src/app/AimField.tsx:60 (AimField)         |     9 |     2 | medium   |
| D36 | The Live panel claims a completed voice changed when its handle ignored the action                      | apps/playground/src/app/LivePanel.tsx:60 (LivePanel)       |     9 |     2 | medium   |
| D37 | A newly opened score draws the previous score's curves for reused voice IDs                             | apps/playground/src/app/useCourses.ts:67 (useCourses)      |     – |     0 | medium   |
| D38 | Score-track replay can stall throughout continuous playback                                             | apps/playground/src/app/useCourses.ts:10 (idle)            |     – |     0 | low      |
| D39 | Late replay results can publish tracks for a subject that is no longer picked                           | apps/playground/src/app/useCourses.ts:66 (useCourses)      |     – |     0 | low      |
| D40 | Resuming within one frame of the end jumps to the beginning                                             | apps/playground/src/app/usePlayback.ts:44 (play)           |     – |     0 | medium   |
| D41 | The global Space shortcut cancels focused buttons                                                       | apps/playground/src/app/usePlayback.ts:60 (key)            |     – |     0 | medium   |
| D42 | Playback keeps syncing an unfocused playground                                                          | apps/playground/src/app/usePlayback.ts:23 (usePlayback)    |     – |     0 | medium   |
| D43 | An external seek to the endpoint suppresses looping for only one frame                                  | apps/playground/src/app/usePlayback.ts:27 (usePlayback)    |     – |     0 | medium   |
| D44 | Finishing non-looping playback can erase live edits                                                     | apps/playground/src/app/usePlayback.ts:29 (usePlayback)    |     – |     0 | medium   |
| D45 | Modulo-based score looping loses elapsed time across multiple laps                                      | apps/playground/src/app/usePlayback.ts:34 (usePlayback)    |     – |     0 | medium   |
| D46 | Playground playback stops on blur without settling its mixes                                            | apps/playground/src/app/usePlayback.ts:53 (usePlayback)    |     – |     0 | medium   |
| D47 | Normal Pause leaves the transport rate running                                                          | apps/playground/src/app/usePlayback.ts:25 (usePlayback)    |     – |     0 | medium   |
