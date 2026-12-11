# site.src.explainers.kit.scene: saturation

Repeated blind reviews of the area `site.src.explainers.kit.scene` (9 files, 911 lines) at the frozen commit
`cfe35f1303`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.22. `skulkr scour report site.src.explainers.kit.scene` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   4 |        5 |   5 |   0 |          – |      – |        – | $0.28 |    $0.06 |     2.4 |
|   2 | codex  |        6 |   4 |        9 |   7 |   2 |       15.1 |    6.1 |    40.5% | $0.28 |    $0.06 |     2.9 |
|   3 | codex  |        6 |   1 |       10 |   5 |   3 |       12.8 |    2.8 |    18.4% | $0.24 |    $0.08 |     1.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |         6 |       15 |        3.0 |    2.5 |    15.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                            | where                                                    | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------|------:|------:|----------|
| D1  | Canvas color lookup can return inherited properties instead of CSS colors                                         | site/src/explainers/kit/ink.ts:41 (readInk)              |     – |     0 | low      |
| D2  | Switching a voice from the keyboard drops focus from its checkbox                                                 | site/src/explainers/kit/ledger-rows.ts:26 (rows)         |     – |     0 | medium   |
| D3  | Ledger columns can show inherited object members for values a voice never wrote                                   | site/src/explainers/kit/Ledger.tsx:69 (Ledger)           |     – |     0 | low      |
| D4  | The explainer kit uses an independent demo clock.                                                                 | site/src/explainers/kit/scene.ts:3 (FRAME)               |     – |     0 | medium   |
| D5  | The ledger displays live weights alongside poses faded toward rest.                                               | site/src/explainers/kit/Ledger.tsx:66 (Ledger)           |     – |     0 | medium   |
| D6  | Ledger formatting can call inherited Object methods as formatters                                                 | site/src/explainers/kit/Ledger.tsx:18 (Ledger)           |     – |     0 | low      |
| D7  | Ledger toggle rows discard additional voices with the same name                                                   | site/src/explainers/kit/Ledger.tsx:93 (rows)             |     – |     0 | low      |
| D8  | The ledger ignores literal CSS voice colors                                                                       | site/src/explainers/kit/Ledger.tsx:54 (Ledger)           |     – |     0 | low      |
| D9  | A nonlinear number line draws the rest marker and the bar origin in the wrong place                               | site/src/explainers/kit/draw.ts:50 (numberLine)          |     – |     0 | low      |
| D10 | A shallow number-line panel overlaps its rows with the axis labels                                                | site/src/explainers/kit/draw.ts:31 (numberLine)          |     – |     0 | medium   |
| D11 | A large number-line domain can freeze the canvas and page                                                         | site/src/explainers/kit/draw.ts:40 (numberLine)          |     – |     0 | low      |
| D12 | Dashed traces lose their dash cadence on sloped series                                                            | site/src/explainers/kit/draw.ts:173 (trace)              |     – |     0 | low      |
| D13 | The explainer player runs on its own clock and computes repeat motion in the frame loop                           | site/src/explainers/kit/playhead.ts:81 (Playhead.sync)   |     1 |     3 | high     |
| D14 | Once playback stops when the debugger-held mix has yet to reach the end                                           | site/src/explainers/kit/playhead.ts:92 (Playhead.sync)   |     – |     0 | medium   |
| D15 | Resuming a loop from an end scrub immediately jumps to the start                                                  | site/src/explainers/kit/playhead.ts:31 (advance)         |     – |     0 | low      |
| D16 | A throwing twin factory leaks the newly created main player                                                       | site/src/explainers/kit/players.ts:35 (usePlayers)       |     – |     0 | low      |
| D17 | Looping across an unplayed end skips the tail of the scene                                                        | site/src/explainers/kit/playhead.ts:92 (Playhead.sync)   |     – |     0 | medium   |
| D18 | A debugger seek can leave the playhead outside the timeline bounds.                                               | site/src/explainers/kit/playhead.ts:104 (Playhead.moved) |     – |     0 | low      |
| D19 | ticksFor can return more ticks than its stated maximum                                                            | site/src/explainers/kit/draw.ts:33 (ticksFor)            |     1 |     2 | low      |
| D20 | The hidden-tab comparison advances its twin independently of the main score                                       | site/src/explainers/kit/players.ts:39 (usePlayers)       |     1 |     3 | medium   |
| D21 | Looping restores an older playback rate at the wrap                                                               | site/src/explainers/kit/playhead.ts:113 (Playhead.sync)  |     1 |     2 | medium   |
| D22 | After a debugger seek, the ledger combines cached poses with weights from a different frame                       | site/src/explainers/kit/Ledger.tsx:71 (Ledger)           |     1 |     1 | low      |
| D23 | Large negative overshoots clip the State explainer's numeric readout.                                             | site/src/explainers/kit/draw.ts:127 (numberLine)         |     2 |     1 | medium   |
| D24 | A late frame can advance Once playback past the timeline end.                                                     | site/src/explainers/kit/playhead.ts:101 (Playhead.sync)  |     2 |     1 | medium   |
| D25 | A delayed wrap can discard the start of the next run before seeking back to it.                                   | site/src/explainers/kit/playhead.ts:94 (Playhead.sync)   |     2 |     1 | medium   |
| D26 | The settled Channel ledger can display a product that differs from the product of its displayed factors.          | site/src/explainers/kit/settle.ts:148 (settled)          |     2 |     2 | medium   |
| D27 | Number-line ticks are drawn at different positions than the values they represent.                                | site/src/explainers/kit/draw.ts:85 (numberLine)          |     3 |     1 | low      |
| D28 | After a slow frame, once-mode playback overshoots and shows motion past the slider's end                          | site/src/explainers/kit/playhead.ts:104 (Playhead.sync)  |     – |     0 | medium   |
| D29 | The Time twin player keeps advancing while the main mix is held                                                   | site/src/explainers/kit/players.ts:44 (usePlayers)       |     – |     0 | medium   |
| D30 | A fractional seek moves the slider while the held mix stays where it was                                          | site/src/explainers/kit/playhead.ts:71 (Playhead.seek)   |     – |     0 | low      |
| D31 | A slow sync can leave repeat playback stuck past the end instead of wrapping                                      | site/src/explainers/kit/playhead.ts:113 (Playhead.sync)  |     – |     0 | medium   |
| D32 | A long frame can evict the loop start from the tape before the wrap seeks back to it                              | site/src/explainers/kit/playhead.ts:94 (Playhead.sync)   |     – |     0 | medium   |
| D33 | Number-line tick generation produces more ticks than the requested maximum                                        | site/src/explainers/kit/draw.ts:34 (ticksFor)            |     – |     0 | low      |
| D34 | The paused slider rounds a debugger seek down to a sample boundary, so it shows a different position from the mix | site/src/explainers/kit/playhead.ts:127 (Playhead.moved) |     – |     0 | low      |
