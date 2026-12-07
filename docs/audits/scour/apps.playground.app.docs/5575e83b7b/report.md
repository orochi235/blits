# apps.playground.app.docs: saturation

Repeated blind reviews of the area `apps.playground.app.docs` (10 files, 869 lines) at the frozen commit
`5575e83b7b`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: D1 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.35. `skulkr scour report apps.playground.app.docs` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.37 |    $0.04 |     2.5 |
|   2 | codex  |       10 |   2 |       12 |   4 |   8 |       12.5 |    0.5 |     4.0% | $0.26 |    $0.05 |     2.1 |
|   3 | codex  |        8 |   3 |       15 |   7 |   3 |       20.4 |    5.4 |    17.5% | $0.36 |    $0.07 |     2.8 |
|   4 | codex  |       10 |   3 |       18 |   8 |   4 |       24.0 |    6.0 |    15.8% | $0.37 |    $0.08 |     3.0 |
|   5 | codex  |       11 |   3 |       21 |   8 |   7 |       24.7 |    3.7 |    11.4% | $0.36 |    $0.08 |     2.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       21 |       23.6 |    2.6 |     9.1% |       – |
| all sources | Chao2     |         6 |       21 |        5.0 |    2.6 |     9.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                               | where                                                      | first | codex | severity |
|-----|--------------------------------------------------------------------------------------|------------------------------------------------------------|------:|------:|----------|
| D1  | Live aiming reads authored levels after the user has moved the live sliders          | apps/playground/src/app/AimField.tsx:58 (AimField)         |     1 |     5 | medium   |
| D2  | Losing the picked subject silently turns a subject-only fade into a whole-voice fade | apps/playground/src/app/FadeControls.tsx:116 (fadeOptions) |     1 |     5 | medium   |
| D3  | Live rate controls block backward playback for owners and running spans              | apps/playground/src/app/LivePanel.tsx:68 (LivePanel)       |     5 |     1 | medium   |
| D4  | Explicit zero mute duration falls back to each voice's configured fade               | apps/playground/src/app/LiveMix.tsx:31 (LiveMix)           |     1 |     5 | medium   |
| D5  | Resuming within one frame of the end jumps to the beginning                          | apps/playground/src/app/usePlayback.ts:44 (play)           |     1 |     5 | medium   |
| D6  | The global Space shortcut cancels focused buttons                                    | apps/playground/src/app/usePlayback.ts:60 (key)            |     1 |     2 | medium   |
| D7  | Rejected live aim values still activate the live-change badge                        | apps/playground/src/app/AimField.tsx:59 (AimField)         |     1 |     3 | low      |
| D8  | Group seek readout can show a solo's stronger guarantee                              | apps/playground/src/app/LivePanel.tsx:101 (LivePanel)      |     1 |     2 | medium   |
| D9  | The seek-mode badge promises replay when a backward scrub can rebuild                | apps/playground/src/app/Transport.tsx:117 (Transport)      |     1 |     2 | low      |
| D10 | Playback keeps syncing an unfocused playground                                       | apps/playground/src/app/usePlayback.ts:23 (usePlayback)    |     1 |     4 | medium   |
| D11 | An external seek to the endpoint suppresses looping for only one frame               | apps/playground/src/app/usePlayback.ts:27 (usePlayback)    |     1 |     1 | medium   |
| D12 | Finishing non-looping playback can erase live edits                                  | apps/playground/src/app/usePlayback.ts:29 (usePlayback)    |     2 |     1 | medium   |
| D13 | Rise is offered as a reversal for a picked-subject fade                              | apps/playground/src/app/FadeControls.tsx:96 (fadeNodes)    |     2 |     2 | low      |
| D14 | Fade duration and deadline cannot be switched back to auto                           | apps/playground/src/app/FadeControls.tsx:42 (fadeNodes)    |     3 |     2 | medium   |
| D15 | A sparse target bypasses validation and sends an undefined coordinate                | apps/playground/src/app/AimField.tsx:44 (aimOf)            |     3 |     1 | low      |
| D16 | Modulo-based score looping loses elapsed time across multiple laps                   | apps/playground/src/app/usePlayback.ts:34 (usePlayback)    |     3 |     2 | medium   |
| D17 | The live motion inputs suggest invalid expressions for scalar and color voices       | apps/playground/src/app/AimField.tsx:73 (AimField)         |     4 |     1 | low      |
| D18 | Immediate live voice changes leave the paused stage showing the old pose             | apps/playground/src/app/LivePanel.tsx:63 (LivePanel)       |     4 |     2 | medium   |
| D19 | A very small fixed step can hang the playground on a built-in preset                 | apps/playground/src/app/MixPanel.tsx:76 (MixPanel)         |     4 |     1 | low      |
| D20 | Toggling mix timing options off and on discards their configured values              | apps/playground/src/app/MixPanel.tsx:75 (MixPanel)         |     5 |     1 | low      |
| D21 | Live rate inputs lose focus when a running ramp changes the displayed rate           | apps/playground/src/app/LivePanel.tsx:71 (LivePanel)       |     5 |     1 | medium   |
