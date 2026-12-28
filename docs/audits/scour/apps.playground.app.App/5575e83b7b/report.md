# apps.playground.app.App: saturation

Repeated blind reviews of the area `apps.playground.app.App` (8 files, 986 lines) at the frozen commit
`5575e83b7b`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D28 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.29. `skulkr ledger report apps.playground.app.App` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |   8 |       11 |  11 |   0 |          – |      – |        – | $0.31 |    $0.03 |     2.4 |
|   2 | codex  |       12 |   4 |       15 |   7 |   8 |       16.5 |    1.5 |     9.3% | $0.33 |    $0.04 |     2.4 |
|   3 | codex  |        8 |   2 |       17 |   6 |   8 |       18.5 |    1.5 |     8.3% | $0.29 |    $0.06 |     2.2 |
|   4 | codex  |       13 |   4 |       21 |   8 |   5 |       25.8 |    4.8 |    12.5% | $0.28 |    $0.06 |     2.4 |
|   5 | codex  |       10 |   1 |       22 |   8 |   4 |       28.4 |    6.4 |    11.6% | $0.31 |    $0.07 |     2.5 |
|   6 | codex  |        8 |   8 |       30 |  16 |   4 |       56.7 |   26.7 |    23.1% | $0.44 |    $0.07 |     2.8 |
|   7 | codex  |        6 |   2 |       32 |  14 |   8 |       42.5 |   10.5 |    17.0% | $0.36 |    $0.07 |     2.8 |
|   8 | codex  |        8 |   3 |       35 |  15 |   7 |       49.1 |   14.1 |    17.2% | $0.30 |    $0.07 |     2.0 |
|   9 | codex  |        7 |   1 |       36 |  13 |   9 |       44.3 |    8.3 |    13.2% | $0.52 |    $0.09 |     3.6 |
|  10 | codex  |        7 |   1 |       37 |  12 |  10 |       43.5 |    6.5 |    11.1% | $0.65 |    $0.10 |     4.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       15 |       16.1 |    1.1 |     6.3% |       – |
| all sources | Chao2     |        11 |       37 |       10.0 |    6.5 |    10.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                          | where                                                               | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------|---------------------------------------------------------------------|------:|------:|----------|
| D1  | A faulted voice with a pipe in its ID loses its diagram fault marker                            | apps/playground/src/app/App.tsx:80 (App)                            |     1 |     5 | low      |
| D2  | Scrubbing the score leaves the transport advancing under the pointer                            | apps/playground/src/app/App.tsx:121 (App)                           |     1 |     3 | medium   |
| D3  | The stage text input enforces a shorter limit for supplementary characters                      | apps/playground/src/app/CompositionControls.tsx:142 (StageControls) |     1 |     5 | medium   |
| D4  | Moving a level slider while paused leaves the stage and plots stale.                            | apps/playground/src/app/App.tsx:280 (App)                           |     1 |     3 | medium   |
| D5  | Seeking from the debug panel while paused leaves the playground displaying the old frame.       | apps/playground/src/app/App.tsx:65 (App)                            |     1 |     2 | medium   |
| D6  | Shortening a paused composition can leave the playhead past its end.                            | apps/playground/src/app/App.tsx:101 (App)                           |     1 |     3 | medium   |
| D7  | The header clips the length field on narrow screens.                                            | apps/playground/src/app/Rows.module.css:38 (.bar)                   |     1 |     4 | medium   |
| D8  | The inspector omits each voice's solo color.                                                    | apps/playground/src/app/Inspector.tsx:41 (Inspector)                |     1 |     1 | medium   |
| D9  | Reloading a stock preset clears the preset menu selection.                                      | apps/playground/src/app/Header.tsx:34 (Header)                      |     1 |     1 | low      |
| D10 | Changing level bounds can leave the active slider value outside those bounds.                   | apps/playground/src/app/App.tsx:101 (App)                           |     1 |     3 | medium   |
| D11 | The read-only share field suppresses composition undo.                                          | apps/playground/src/app/undoKeys.ts:12 (keepsOwnUndo)               |     1 |     5 | low      |
| D12 | Invalid shared links produce no visible error on the default tab.                               | apps/playground/src/app/App.tsx:195 (App)                           |     2 |     2 | medium   |
| D13 | Opening a composition can leave the previous composition's level names in the controls.         | apps/playground/src/app/CompositionControls.tsx:223 (LevelsPanel)   |     2 |     4 | low      |
| D14 | The announced-mark example fails for voices inside owner groups.                                | apps/playground/src/app/AnnouncedFields.tsx:38 (marksSchema)        |     2 |     1 | medium   |
| D15 | An imported voice can collide with the inspector mix trace's React key.                         | apps/playground/src/app/Inspector.tsx:59 (Inspector)                |     2 |     4 | low      |
| D16 | Score compilation leaves its mix unnamed.                                                       | apps/playground/src/app/App.tsx:118 (App)                           |     3 |     2 | low      |
| D17 | Track sampling leaves the full mix and solo mixes unnamed.                                      | apps/playground/src/app/App.tsx:119 (App)                           |     3 |     2 | low      |
| D18 | An earlier clipboard request can replace the latest share result                                | apps/playground/src/app/App.tsx:151 (copyLink)                      |     4 |     1 | low      |
| D19 | Looping computes the next lap in the animation callback                                         | apps/playground/src/app/App.tsx:67 (App)                            |     4 |     1 | medium   |
| D20 | A new mark can be scheduled beyond the score end                                                | apps/playground/src/app/AnnouncedFields.tsx:56 (AnnouncedFields)    |     4 |     1 | low      |
| D21 | The playground skips the required focus-loss settling                                           | apps/playground/src/app/App.tsx:67 (App)                            |     4 |     1 | low      |
| D22 | Editing the score recomputes the full offline preview even when the score tracks are collapsed. | apps/playground/src/app/App.tsx:119 (App)                           |     5 |     1 | medium   |
| D23 | Fold state retains IDs from every composition opened                                            | apps/playground/src/app/useScore.ts:16 (useScore)                   |     – |     0 | low      |
| D24 | The score preview creates an unnamed mix                                                        | apps/playground/src/app/useScore.ts:17 (useScore)                   |     – |     0 | low      |
| D25 | Track visibility is read outside the lab that owns its storage                                  | apps/playground/src/app/App.tsx:115 (App)                           |     6 |     4 | medium   |
| D26 | Deleting a voice can leave another voice waiting on a missing target                            | apps/playground/src/app/App.tsx:132 (deleteVoice)                   |     6 |     4 | medium   |
| D27 | Opening another score can retain the previous score's selected voice                            | apps/playground/src/app/App.tsx:123 (App)                           |     6 |     2 | low      |
| D28 | The playground freezes abruptly when its window loses focus instead of settling                 | apps/playground/src/app/App.tsx:71 (App)                            |     6 |     5 | medium   |
| D29 | A recording can write one composition's slider samples into another                             | apps/playground/src/app/useTakes.ts:12 (useTakes)                   |     6 |     2 | medium   |
| D30 | Recording across a lap silently drops the start of the next lap                                 | apps/playground/src/app/useTakes.ts:20 (useTakes)                   |     6 |     4 | medium   |
| D31 | The plots' playhead stops at the last sample when the stage faults                              | apps/playground/src/app/Inspector.tsx:23 (Inspector)                |     6 |     1 | low      |
| D32 | The announced-mark example omits the score requirement                                          | apps/playground/src/app/AnnouncedFields.tsx:38 (marksSchema)        |     6 |     1 | low      |
| D33 | An authored score marker disappears when its live announcement ages out                         | apps/playground/src/app/App.tsx:111 (App)                           |     7 |     1 | low      |
| D34 | Deselecting the stage subject silently plots subject zero in the score                          | apps/playground/src/app/App.tsx:117 (App)                           |     7 |     2 | low      |
| D35 | Editing an announced mark can strand a voice that was already placed                            | apps/playground/src/app/AnnouncedFields.tsx:52 (AnnouncedFields)    |     8 |     2 | medium   |
| D36 | A picked subject with no successful samples receives the no-selection prompt                    | apps/playground/src/app/Inspector.tsx:19 (Inspector)                |     8 |     2 | low      |
| D37 | Inspector plot tooltips display internal IDs for voices and groups                              | apps/playground/src/app/Inspector.tsx:27 (Inspector)                |     8 |     3 | low      |
| D38 | A canceled level drag is saved by the next drag                                                 | apps/playground/src/app/useTakes.ts:14 (useTakes)                   |     9 |     2 | medium   |
| D39 | Ordered color edits can outgrow the running player's frame buffers                              | apps/playground/src/app/App.tsx:60 (App)                            |    10 |     1 | high     |
| D40 | The header clips the length field on narrow screens.                                            | apps/playground/src/app/Rows.module.css:38 (.bar)                   |     – |     0 | medium   |
| D41 | Reloading a stock preset clears the preset menu selection.                                      | apps/playground/src/app/Header.tsx:34 (Header)                      |     – |     0 | low      |
