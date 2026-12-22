# apps.playground.widgets.MixerDesk: saturation

Repeated blind reviews of the area `apps.playground.widgets.MixerDesk` (6 files, 522 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Stopped: D10 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.23. `skulkr scour report apps.playground.widgets.MixerDesk` rewrites this file from the ledger.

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

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        4 |        4.0 |    0.0 |     0.0% |       – |
| all sources | Chao2     |        10 |       13 |       10.0 |    0.1 |     1.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                   | where                                                                              | first | codex | severity |
|-----|--------------------------------------------------------------------------|------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Selecting a strip breaks the visible bus lines through its column        | apps/playground/src/widgets/MixerDesk/MixerDesk.module.css:64 (.strip.picked .hit) |     1 |     4 | medium   |
| D2  | A group loses its live weight when its label needs the same space        | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:95 (MixerDesk)                 |     1 |     5 | medium   |
| D3  | Switching desk presets leaves the story reporting an invisible selection | apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx:56 (Picking)           |     1 |     5 | low      |
| D4  | Keyboard users cannot clear the story's selection                        | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:46 (MixerDesk)                 |     1 |     5 | medium   |
| D5  | Truncation can display a replacement glyph inside a name                 | apps/playground/src/widgets/MixerDesk/layout.ts:71 (clipped)                       |     1 |     5 | low      |
| D6  | Repeated bus IDs make a tap look stronger than its meter                 | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:156 (MixerDesk)                |     1 |     1 | low      |
| D7  | Long bus readouts spill out of the rule box                              | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:83 (MixerDesk)                 |     1 |     5 | medium   |
| D8  | Wide strip names can overlap group brackets or extend above the desk.    | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:146 (MixerDesk)                |     2 |     2 | low      |
| D9  | Hovering over a strip obscures the bus lines beneath it.                 | apps/playground/src/widgets/MixerDesk/MixerDesk.module.css:59 (.strip:hover .hit)  |     4 |     2 | medium   |
| D10 | Narrow live groups lose their entire visible label                       | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:153 (MixerDesk)                |     6 |     5 | medium   |
| D11 | Read-only desks expose buttons that do nothing                           | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:47 (MixerDesk)                 |     6 |     3 | low      |
| D12 | Bus names with a common prefix become indistinguishable                  | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:97 (MixerDesk)                 |     6 |     2 | low      |
| D13 | Fitted text keeps its initial measurement after font metrics change      | apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:28 (FittedText)                |     9 |     2 | low      |
