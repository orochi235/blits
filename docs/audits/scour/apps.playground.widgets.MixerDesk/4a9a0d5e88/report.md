# apps.playground.widgets.MixerDesk: saturation

Repeated blind reviews of the area `apps.playground.widgets.MixerDesk` (6 files, 522 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D15 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.20. `skulkr ledger report apps.playground.widgets.MixerDesk` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.12 |    $0.02 |     1.0 |
|   2 | codex  |        7 |   1 |        8 |   2 |   6 |        8.2 |    0.2 |     2.0% | $0.09 |    $0.03 |     1.1 |
|   3 | codex  |        6 |   0 |        8 |   2 |   0 |        8.7 |    0.7 |     5.0% | $0.09 |    $0.04 |     0.9 |
|   4 | codex  |        7 |   1 |        9 |   2 |   1 |        9.4 |    0.4 |     5.6% | $0.10 |    $0.04 |     1.1 |
|   5 | codex  |        6 |   0 |        9 |   1 |   2 |        9.2 |    0.2 |     1.5% | $0.10 |    $0.06 |     0.9 |
|   6 | codex  |        3 |   3 |       12 |   4 |   2 |       15.3 |    3.3 |     9.0% | $0.15 |    $0.05 |     1.0 |
|   7 | codex  |        2 |   0 |       12 |   2 |   4 |       12.4 |    0.4 |     3.1% | $0.13 |    $0.06 |     0.6 |
|   8 | codex  |        2 |   0 |       12 |   1 |   4 |       12.1 |    0.1 |     1.1% | $0.14 |    $0.08 |     0.8 |
|   9 | codex  |        2 |   1 |       13 |   2 |   4 |       13.4 |    0.4 |     3.1% | $0.20 |    $0.09 |     1.2 |
|  10 | codex  |        3 |   0 |       13 |   1 |   4 |       13.1 |    0.1 |     1.2% | $0.16 |    $0.10 |     0.9 |
|  11 | codex  |        2 |   2 |       15 |   3 |   4 |       16.0 |    1.0 |     4.9% | $0.22 |    $0.10 |     1.8 |
|  12 | codex  |        4 |   4 |       19 |   7 |   4 |       24.6 |    5.6 |    12.2% | $0.24 |    $0.09 |     1.9 |
|  13 | codex  |        3 |   1 |       20 |   6 |   6 |       22.8 |    2.8 |     9.4% | $0.24 |    $0.10 |     1.8 |
|  14 | codex  |        3 |   1 |       21 |   6 |   6 |       23.8 |    2.8 |     9.0% | $0.21 |    $0.10 |     1.5 |
|  15 | codex  |        2 |   1 |       22 |   7 |   5 |       26.6 |    4.6 |    10.6% | $0.19 |    $0.11 |     1.5 |
|  16 | codex  |        3 |   2 |       24 |   9 |   4 |       33.5 |    9.5 |    13.5% | $0.17 |    $0.11 |     1.4 |
|  17 | codex  |        5 |   1 |       25 |   8 |   6 |       30.0 |    5.0 |    10.8% | $0.29 |    $0.11 |     3.3 |
|  18 | codex  |        4 |   0 |       25 |   7 |   7 |       28.3 |    3.3 |     8.7% | $0.27 |    $0.12 |     2.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         8 |       12 |       17.3 |    5.3 |    20.2% |       – |
| all sources | Chao2     |        18 |       25 |       18.0 |    3.3 |     8.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                              | where                                                                              | first | codex | severity |
|-----|-------------------------------------------------------------------------------------|------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Selecting a strip breaks the visible bus lines through its column                   | apps/playground/src/widgets/MixerDesk/MixerDesk.module.css:64 (.strip.picked .hit) |     1 |     4 | medium   |
| D2  | A group loses its live weight when its label needs the same space                   | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:95 (MixerDesk)                 |     1 |     5 | medium   |
| D3  | Switching desk presets leaves the story reporting an invisible selection            | apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx:56 (Picking)           |     1 |     5 | low      |
| D4  | Keyboard users cannot clear the story's selection                                   | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:46 (MixerDesk)                 |     1 |     5 | medium   |
| D5  | Truncation can display a replacement glyph inside a name                            | apps/playground/src/widgets/MixerDesk/layout.ts:71 (clipped)                       |     1 |     5 | low      |
| D6  | Repeated bus IDs make a tap look stronger than its meter                            | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:156 (MixerDesk)                |     1 |     1 | low      |
| D7  | Long bus readouts spill out of the rule box                                         | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:83 (MixerDesk)                 |     1 |     5 | medium   |
| D8  | Wide strip names can overlap group brackets or extend above the desk.               | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:146 (MixerDesk)                |     2 |     2 | low      |
| D9  | Hovering over a strip obscures the bus lines beneath it.                            | apps/playground/src/widgets/MixerDesk/MixerDesk.module.css:59 (.strip:hover .hit)  |     4 |     2 | medium   |
| D10 | Narrow live groups lose their entire visible label                                  | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:153 (MixerDesk)                |     6 |     5 | medium   |
| D11 | Read-only desks expose buttons that do nothing                                      | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:47 (MixerDesk)                 |     6 |     3 | low      |
| D12 | Bus names with a common prefix become indistinguishable                             | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:97 (MixerDesk)                 |     6 |     2 | low      |
| D13 | Fitted text keeps its initial measurement after font metrics change                 | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:28 (FittedText)                |     9 |     2 | low      |
| D14 | Adjacent live weight readouts can overlap on a crowded desk                         | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:240 (MixerDesk)                |    11 |     1 | low      |
| D15 | Desk buttons omit the fault status shown on voices and groups                       | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:86 (MixerDesk)                 |    11 |     5 | medium   |
| D16 | The unlit desk fills every tap at full opacity                                      | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:189 (MixerDesk)                |    12 |     1 | medium   |
| D17 | A narrow live bracket can show only the weight for a named group, dropping its name | apps/playground/src/widgets/MixerDesk/layout.ts:90 (bracketText)                   |    12 |     5 | low      |
| D18 | Long built-in color rules are cut off inside the rule box                           | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:131 (MixerDesk)                |    12 |     1 | low      |
| D19 | The offset readout drops digits from the second coordinate                          | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:150 (MixerDesk)                |    12 |     2 | low      |
| D20 | Wide bus labels are cropped at the left edge of the desk                            | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:104 (MixerDesk)                |    13 |     4 | low      |
| D21 | A strip and a group that share the same ID cannot be selected independently         | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:52 (MixerDesk)                 |    14 |     1 | low      |
| D22 | Nested groups are drawn above their enclosing groups                                | apps/playground/src/widgets/MixerDesk/layout.ts:53 (layoutOf)                      |    15 |     2 | medium   |
| D23 | Text measured while the desk is hidden can stay unfitted after the desk is shown    | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:30 (FittedText)                |    16 |     2 | low      |
| D24 | Right-aligned labels overflow their columns in an RTL page                          | apps/playground/src/widgets/MixerDesk/MixerDesk.module.css:8 (busLabel and value)  |    16 |     1 | low      |
| D25 | Strip and group buttons repeatedly select while Space is held                       | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:60 (MixerDesk button)          |    17 |     1 | low      |
