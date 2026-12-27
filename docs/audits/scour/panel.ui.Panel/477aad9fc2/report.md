# panel.ui.Panel: saturation

Repeated blind reviews of the area `panel.ui.Panel` (6 files, 904 lines) at the frozen commit
`477aad9fc2`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Stopped: D2 has been found 7 times, so it goes to a spot fix first. The next defect should cost about $0.10. `skulkr ledger report panel.ui.Panel` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.09 |    $0.02 |     0.9 |
|   2 | codex  |        6 |   2 |        6 |   2 |   4 |        6.3 |    0.3 |     4.0% | $0.22 |    $0.05 |     1.5 |
|   3 | codex  |        5 |   2 |        8 |   4 |   1 |       10.0 |    2.0 |    21.3% | $0.16 |    $0.06 |     1.0 |
|   4 | codex  |        5 |   1 |        9 |   4 |   2 |       12.0 |    3.0 |    15.0% | $0.21 |    $0.08 |     1.5 |
|   5 | codex  |        4 |   0 |        9 |   4 |   1 |       11.4 |    2.4 |    14.8% | $0.18 |    $0.10 |     1.2 |
|   6 | codex  |        2 |   2 |       11 |   6 |   1 |       17.3 |    6.3 |    21.6% | $0.13 |    $0.09 |     0.7 |
|   7 | codex  |        7 |   4 |       15 |  10 |   1 |       34.3 |   19.3 |    29.3% | $0.32 |    $0.09 |     2.6 |
|   8 | codex  |        5 |   1 |       16 |  10 |   2 |       37.9 |   21.9 |    24.9% | $0.22 |    $0.10 |     1.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         2 |        8 |        9.0 |    1.0 |    11.1% |       – |
| all sources | Chao2     |        14 |       16 |        8.0 |   23.2 |    25.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                               | where                                                                               | first | codex | severity |
|-----|--------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A custom grid can remove the preset needed to replace it                             | packages/panel/src/ui/Clock.tsx:157 (gridsWith)                                     |     1 |     2 | low      |
| D2  | A scaled host makes the floating panel miss its position and drag distance           | packages/panel/src/ui/place.ts:81 (originOf)                                        |     1 |     7 | medium   |
| D3  | A moving containing block can carry the floating panel offscreen                     | packages/panel/src/ui/place.ts:113 (usePlace)                                       |     1 |     7 | medium   |
| D4  | A pen leaving one subject row clears a mouse hover on another                        | packages/panel/src/ui/Side.tsx:8 (hoverOn)                                          |     1 |     7 | low      |
| D5  | Scrub can stay at an unacknowledged target after the page reconnects                 | packages/panel/src/ui/Clock.tsx:33 (useScrub)                                       |     2 |     1 | medium   |
| D6  | Screen readers cannot determine whether picking or circles are active                | packages/panel/src/ui/Side.tsx:72 (Side), packages/panel/src/ui/Side.tsx:106 (Side) |     2 |     1 | medium   |
| D7  | Switching from docked to a closed floating panel leaves page picking armed           | packages/panel/src/ui/Panel.tsx:59 (Panel)                                          |     3 |     3 | medium   |
| D8  | The history note promises stepping before the agent has established it is available  | packages/panel/src/ui/Panel.tsx:238 (Notes)                                         |     3 |     1 | low      |
| D9  | A second pick-button press cannot cancel an arm still in transit                     | packages/panel/src/ui/Side.tsx:75 (Side)                                            |     4 |     1 | medium   |
| D10 | The floating panel clips its inspection panes in a short viewport                    | packages/panel/src/ui/panel.css:46 (.bp-window)                                     |     6 |     1 | medium   |
| D11 | Voice names disappear in the sidebar at phone widths                                 | packages/panel/src/ui/panel.css:193 (.bp-voice)                                     |     6 |     1 | medium   |
| D12 | An older unarmed reading can leave page picking armed after the panel closes         | packages/panel/src/ui/Panel.tsx:130 (Panel)                                         |     7 |     1 | medium   |
| D13 | A delayed legacy clock reading can snap the scrubber back before the seek is handled | packages/panel/src/ui/Clock.tsx:38 (useScrub)                                       |     7 |     1 | low      |
| D14 | With an older agent, the step availability note can disagree with the step button    | packages/panel/src/ui/Panel.tsx:250 (Notes)                                         |     7 |     2 | low      |
| D15 | One panel can clear an outline established by another connection                     | packages/panel/src/ui/Side.tsx:8 (hoverOn)                                          |     7 |     1 | low      |
| D16 | Dragging the floating panel from the mix name also selects text                      | packages/panel/src/ui/place.ts:174 (drag)                                           |     8 |     1 | low      |
