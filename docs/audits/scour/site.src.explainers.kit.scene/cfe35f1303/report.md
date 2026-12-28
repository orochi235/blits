# site.src.explainers.kit.scene: saturation

Repeated blind reviews of the area `site.src.explainers.kit.scene` (6 files, 911 lines) at the frozen commit
`cfe35f1303`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.40, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.16. `skulkr ledger report site.src.explainers.kit.scene` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   4 |        5 |   5 |   0 |          – |      – |        – | $0.28 |    $0.06 |     2.4 |
|   2 | codex  |        6 |   4 |        9 |   7 |   2 |       15.1 |    6.1 |    40.5% | $0.28 |    $0.06 |     2.9 |
|   3 | codex  |        6 |   1 |       10 |   5 |   3 |       12.8 |    2.8 |    18.4% | $0.24 |    $0.08 |     1.8 |
|   4 | codex  |        6 |   5 |       16 |  11 |   3 |       31.1 |   15.1 |    40.5% | $0.31 |    $0.07 |     1.9 |
|   5 | codex  |        9 |   5 |       22 |  14 |   6 |       35.1 |   13.1 |    36.0% | $0.46 |    $0.07 |     3.2 |
|   6 | codex  |        7 |   2 |       24 |  12 |  10 |       30.0 |    6.0 |    23.1% | $0.29 |    $0.08 |     1.7 |
|   7 | codex  |        8 |   1 |       25 |  12 |   6 |       35.3 |   10.3 |    21.9% | $0.40 |    $0.09 |     2.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |       16 |       20.6 |    4.6 |    16.9% |       – |
| all sources | Chao2     |        10 |       30 |        7.0 |    8.5 |    19.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                            | where                                                      | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------|------:|------:|----------|
| D1  | Canvas color lookup can return inherited properties instead of CSS colors                                         | site/src/explainers/kit/ink.ts:41 (readInk)                |     – |     0 | low      |
| D2  | Switching a voice from the keyboard drops focus from its checkbox                                                 | site/src/explainers/kit/ledger-rows.ts:26 (rows)           |     – |     0 | medium   |
| D3  | Ledger columns can show inherited object members for values a voice never wrote                                   | site/src/explainers/kit/Ledger.tsx:69 (Ledger)             |     – |     0 | low      |
| D4  | The explainer kit uses an independent demo clock.                                                                 | site/src/explainers/kit/scene.ts:3 (FRAME)                 |     – |     0 | medium   |
| D5  | The ledger displays live weights alongside poses faded toward rest.                                               | site/src/explainers/kit/Ledger.tsx:66 (Ledger)             |     – |     0 | medium   |
| D6  | Ledger formatting can call inherited Object methods as formatters                                                 | site/src/explainers/kit/Ledger.tsx:18 (Ledger)             |     – |     0 | low      |
| D7  | Ledger toggle rows discard additional voices with the same name                                                   | site/src/explainers/kit/Ledger.tsx:93 (rows)               |     5 |     1 | low      |
| D8  | The ledger ignores literal CSS voice colors                                                                       | site/src/explainers/kit/Ledger.tsx:54 (Ledger)             |     – |     0 | low      |
| D9  | A nonlinear number line draws the rest marker and the bar origin in the wrong place                               | site/src/explainers/kit/draw.ts:50 (numberLine)            |     – |     0 | low      |
| D10 | A shallow number-line panel overlaps its rows with the axis labels                                                | site/src/explainers/kit/draw.ts:31 (numberLine)            |     – |     0 | medium   |
| D11 | A large number-line domain can freeze the canvas and page                                                         | site/src/explainers/kit/draw.ts:40 (numberLine)            |     – |     0 | low      |
| D12 | Dashed traces lose their dash cadence on sloped series                                                            | site/src/explainers/kit/draw.ts:173 (trace)                |     – |     0 | low      |
| D13 | The explainer player runs on its own clock and computes repeat motion in the frame loop                           | site/src/explainers/kit/playhead.ts:81 (Playhead.sync)     |     1 |     3 | high     |
| D14 | Once playback stops when the debugger-held mix has yet to reach the end                                           | site/src/explainers/kit/playhead.ts:92 (Playhead.sync)     |     – |     0 | medium   |
| D15 | Resuming a loop from an end scrub immediately jumps to the start                                                  | site/src/explainers/kit/playhead.ts:31 (advance)           |     – |     0 | low      |
| D16 | A throwing twin factory leaks the newly created main player                                                       | site/src/explainers/kit/players.ts:35 (usePlayers)         |     – |     0 | low      |
| D17 | Looping across an unplayed end skips the tail of the scene                                                        | site/src/explainers/kit/playhead.ts:92 (Playhead.sync)     |     – |     0 | medium   |
| D18 | A debugger seek can leave the playhead outside the timeline bounds.                                               | site/src/explainers/kit/playhead.ts:104 (Playhead.moved)   |     – |     0 | low      |
| D19 | ticksFor can return more ticks than its stated maximum                                                            | site/src/explainers/kit/draw.ts:33 (ticksFor)              |     1 |     2 | low      |
| D20 | The hidden-tab comparison advances its twin independently of the main score                                       | site/src/explainers/kit/players.ts:39 (usePlayers)         |     1 |     5 | medium   |
| D21 | Looping restores an older playback rate at the wrap                                                               | site/src/explainers/kit/playhead.ts:113 (Playhead.sync)    |     1 |     2 | medium   |
| D22 | After a debugger seek, the ledger combines cached poses with weights from a different frame                       | site/src/explainers/kit/Ledger.tsx:71 (Ledger)             |     1 |     1 | low      |
| D23 | Large negative overshoots clip the State explainer's numeric readout.                                             | site/src/explainers/kit/draw.ts:127 (numberLine)           |     2 |     1 | medium   |
| D24 | A late frame can advance Once playback past the timeline end.                                                     | site/src/explainers/kit/playhead.ts:101 (Playhead.sync)    |     2 |     1 | medium   |
| D25 | A delayed wrap can discard the start of the next run before seeking back to it.                                   | site/src/explainers/kit/playhead.ts:94 (Playhead.sync)     |     2 |     1 | medium   |
| D26 | The settled Channel ledger can display a product that differs from the product of its displayed factors.          | site/src/explainers/kit/settle.ts:148 (settled)            |     2 |     2 | medium   |
| D27 | Number-line ticks are drawn at different positions than the values they represent.                                | site/src/explainers/kit/draw.ts:85 (numberLine)            |     3 |     1 | low      |
| D28 | After a slow frame, once-mode playback overshoots and shows motion past the slider's end                          | site/src/explainers/kit/playhead.ts:104 (Playhead.sync)    |     – |     0 | medium   |
| D29 | The Time twin player keeps advancing while the main mix is held                                                   | site/src/explainers/kit/players.ts:44 (usePlayers)         |     4 |     1 | medium   |
| D30 | A fractional seek moves the slider while the held mix stays where it was                                          | site/src/explainers/kit/playhead.ts:71 (Playhead.seek)     |     – |     0 | low      |
| D31 | A slow sync can leave repeat playback stuck past the end instead of wrapping                                      | site/src/explainers/kit/playhead.ts:113 (Playhead.sync)    |     – |     0 | medium   |
| D32 | A long frame can evict the loop start from the tape before the wrap seeks back to it                              | site/src/explainers/kit/playhead.ts:94 (Playhead.sync)     |     – |     0 | medium   |
| D33 | Number-line tick generation produces more ticks than the requested maximum                                        | site/src/explainers/kit/draw.ts:34 (ticksFor)              |     – |     0 | low      |
| D34 | The paused slider rounds a debugger seek down to a sample boundary, so it shows a different position from the mix | site/src/explainers/kit/playhead.ts:127 (Playhead.moved)   |     – |     0 | low      |
| D35 | The focus fade scales rendered poses outside the explainer mixes                                                  | site/src/explainers/kit/settle.ts:89 (settled)             |     – |     0 | medium   |
| D36 | The settle mix stops updating the display once its animation goes idle                                            | site/src/explainers/kit/settle.ts:75 (useSettle)           |     – |     0 | low      |
| D37 | Settling detaches a channel's scale method from its receiver                                                      | site/src/explainers/kit/settle.ts:90 (settled)             |     – |     0 | low      |
| D38 | Settling leaves the solo lamps lit                                                                                | site/src/explainers/kit/settle.ts:86 (settled)             |     – |     0 | medium   |
| D39 | Signal's lamps never settle on window blur                                                                        | site/src/explainers/kit/settle.ts:93 (settled)             |     – |     0 | medium   |
| D40 | Settling ignores the weight threshold of a last channel                                                           | site/src/explainers/kit/settle.ts:90 (settled)             |     – |     0 | medium   |
| D41 | Scrubbing backward on a boomerang's return leg can restart at zero                                                | site/src/explainers/kit/playhead.ts:65 (Playhead.seek)     |     4 |     2 | medium   |
| D42 | A delayed animation frame discards all elapsed playback time                                                      | site/src/explainers/kit/playhead.ts:85 (Playhead.sync)     |     4 |     3 | medium   |
| D43 | A boomerang loses the elapsed time beyond its return to the start                                                 | site/src/explainers/kit/playhead.ts:94 (Playhead.sync)     |     4 |     3 | medium   |
| D44 | A non-grid endpoint wraps on the first frame after resuming                                                       | site/src/explainers/kit/playhead.ts:110 (Playhead.sync)    |     4 |     3 | medium   |
| D45 | Blurring the Role explainer breaks the role's handover for the focused subject                                    | site/src/explainers/kit/settle.ts:170 (settled)            |     4 |     3 | medium   |
| D46 | A boomerang skips the first interval on its return leg                                                            | site/src/explainers/kit/playhead.ts:126 (Playhead.sync)    |     5 |     2 | medium   |
| D47 | Pausing the mix on a boomerang's return leg sends the explainer back to zero                                      | site/src/explainers/kit/playhead.ts:95 (Playhead.sync)     |     5 |     3 | medium   |
| D48 | A loop can replay old panel rate changes on subsequent laps                                                       | site/src/explainers/kit/playhead.ts:126 (Playhead.sync)    |     5 |     1 | medium   |
| D49 | Loop and boomerang can turn before running an event at an off-grid endpoint                                       | site/src/explainers/kit/playhead.ts:119 (Playhead.sync)    |     5 |     2 | medium   |
| D50 | A loop cannot restart when a slow frame ages its opening out of history                                           | site/src/explainers/kit/playhead.ts:126 (Playhead.sync)    |     5 |     1 | medium   |
| D51 | The playhead documents the wake subscription as a seek subscription                                               | site/src/explainers/kit/playhead.ts:148 (Playhead.onWoken) |     6 |     1 | low      |
| D52 | Focus settling bypasses the scene mixes' gains                                                                    | site/src/explainers/kit/settle.ts:140 (settled)            |     6 |     1 | medium   |
| D53 | Scene options accept a listing choice the kit always overrides                                                    | site/src/explainers/kit/scene.ts:37 (Scene.options)        |     7 |     1 | low      |
