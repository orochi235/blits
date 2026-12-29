# panel.ui.Panel: saturation

Repeated blind reviews of the area `panel.ui.Panel` (4 files, 904 lines) at the frozen commit
`477aad9fc2`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.94). The next defect should cost about $0.31. `skulkr ledger report panel.ui.Panel` rewrites this file from the ledger.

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
|   7 | codex  |        7 |   4 |       14 |   9 |   1 |       29.4 |   15.4 |    27.1% | $0.32 |    $0.09 |     2.6 |
|   8 | codex  |        5 |   1 |       15 |   9 |   2 |       32.7 |   17.7 |    22.9% | $0.22 |    $0.10 |     1.3 |
|   9 | codex  |        7 |   7 |       21 |  15 |   2 |       71.0 |   50.0 |    33.8% | $0.32 |    $0.09 |     2.8 |
|  10 | codex  |       10 |   5 |       26 |  16 |   6 |       45.2 |   19.2 |    28.4% | $0.40 |    $0.09 |     3.7 |
|  11 | codex  |        6 |   1 |       27 |  14 |   7 |       39.7 |   12.7 |    21.9% | $0.27 |    $0.09 |     2.2 |
|  12 | codex  |        7 |   4 |       31 |  17 |   7 |       49.9 |   18.9 |    24.3% | $0.32 |    $0.09 |     3.0 |
|  13 | codex  |        6 |   1 |       32 |  17 |   8 |       48.7 |   16.7 |    22.5% | $0.25 |    $0.10 |     2.2 |
|  14 | codex  |        3 |   3 |       35 |  20 |   8 |       58.2 |   23.2 |    25.8% | $0.29 |    $0.10 |     2.2 |
|  15 | codex  |        3 |   2 |       37 |  22 |   8 |       65.2 |   28.2 |    27.9% | $0.30 |    $0.10 |     2.2 |
|  16 | codex  |        4 |   3 |       40 |  24 |   9 |       70.0 |   30.0 |    28.9% | $0.28 |    $0.10 |     2.2 |
|  17 | codex  |        4 |   3 |       43 |  27 |   8 |       85.9 |   42.9 |    31.4% | $0.41 |    $0.10 |     2.9 |
|  18 | codex  |        2 |   0 |       43 |  26 |   9 |       78.5 |   35.5 |    29.7% | $0.28 |    $0.11 |     2.0 |
|  19 | codex  |        3 |   0 |       43 |  24 |  10 |       70.3 |   27.3 |    26.4% | $0.29 |    $0.12 |     2.0 |
|  20 | codex  |        3 |   2 |       45 |  26 |   9 |       80.7 |   35.7 |    27.9% | $0.31 |    $0.12 |     2.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         7 |       13 |       28.4 |   15.4 |    43.4% |       – |
| all sources | Chao2     |        26 |       45 |       20.0 |   36.1 |    28.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                             | where                                                                                       | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A custom grid can remove the preset needed to replace it                                                                           | packages/panel/src/ui/Clock.tsx:157 (gridsWith)                                             |     1 |     2 | low      |
| D2  | A scaled host makes the floating panel miss its position and drag distance                                                         | packages/panel/src/ui/place.ts:81 (originOf)                                                |     1 |     7 | medium   |
| D3  | A moving containing block can carry the floating panel offscreen                                                                   | packages/panel/src/ui/place.ts:113 (usePlace)                                               |     1 |     7 | medium   |
| D4  | A pen leaving one subject row clears a mouse hover on another                                                                      | packages/panel/src/ui/Side.tsx:8 (hoverOn)                                                  |     1 |     7 | low      |
| D5  | Scrub can stay at an unacknowledged target after the page reconnects                                                               | packages/panel/src/ui/Clock.tsx:33 (useScrub)                                               |     2 |     1 | medium   |
| D6  | Screen readers cannot determine whether picking or circles are active                                                              | packages/panel/src/ui/Side.tsx:72 (Side), packages/panel/src/ui/Side.tsx:106 (Side)         |     2 |     1 | medium   |
| D7  | Switching from docked to a closed floating panel leaves page picking armed                                                         | packages/panel/src/ui/Panel.tsx:59 (Panel)                                                  |     3 |     3 | medium   |
| D8  | The history note promises stepping before the agent has established it is available                                                | packages/panel/src/ui/Panel.tsx:238 (Notes)                                                 |     3 |     1 | low      |
| D9  | A second pick-button press cannot cancel an arm still in transit                                                                   | packages/panel/src/ui/Side.tsx:75 (Side)                                                    |     4 |     1 | medium   |
| D10 | The floating panel clips its inspection panes in a short viewport                                                                  | packages/panel/src/ui/panel.css:46 (.bp-window)                                             |     6 |     1 | medium   |
| D11 | Voice names disappear in the sidebar at phone widths                                                                               | packages/panel/src/ui/panel.css:193 (.bp-voice)                                             |     6 |     1 | medium   |
| D12 | An older unarmed reading can leave page picking armed after the panel closes                                                       | packages/panel/src/ui/Panel.tsx:130 (Panel)                                                 |     7 |     1 | medium   |
| D13 | A delayed legacy clock reading can snap the scrubber back before the seek is handled                                               | packages/panel/src/ui/Clock.tsx:38 (useScrub)                                               |     7 |     2 | low      |
| D14 | With an older agent, the step availability note can disagree with the step button                                                  | packages/panel/src/ui/Panel.tsx:250 (Notes)                                                 |     7 |     2 | low      |
| D15 | One panel can clear an outline established by another connection                                                                   | packages/panel/src/ui/Side.tsx:8 (hoverOn)                                                  |     7 |     1 | low      |
| D16 | Dragging the floating panel from the mix name also selects text                                                                    | packages/panel/src/ui/place.ts:174 (drag)                                                   |     8 |     1 | low      |
| D17 | Removing the Turkish dotted-I mark leaves canonically equivalent filter text unmatched                                             | packages/panel/src/ui/Panel.tsx:27 (folded)                                                 |     9 |     2 | low      |
| D18 | A renewed connection can keep the previous page's scrub range                                                                      | packages/panel/src/ui/Panel.tsx:119 (Panel subscription)                                    |     9 |     4 | medium   |
| D19 | A failed source subscription leaks the panel's arm listener                                                                        | packages/panel/src/ui/Panel.tsx:91 (Panel subscription effect)                              |     9 |     5 | medium   |
| D20 | Reparenting the host can leave the floating panel out of the top layer                                                             | packages/panel/src/ui/place.ts:122 (usePlace)                                               |     9 |     4 | medium   |
| D21 | The non-popover placement fallback misses layout shifts that come without a scroll or resize, leaving the floating panel misplaced | packages/panel/src/ui/place.ts:131 (usePlace)                                               |     9 |     4 | medium   |
| D22 | Panning a zoomed viewport can keep showing the same half of the floating window                                                    | packages/panel/src/ui/place.ts:159 (usePlace)                                               |     9 |     1 | medium   |
| D23 | A paused mix without a tape advertises playback that cannot run                                                                    | packages/panel/src/ui/Panel.tsx:227 (Notes)                                                 |     9 |     2 | low      |
| D24 | Resizing the floating window makes the collapsed pill keep the window's dimensions                                                 | packages/panel/src/ui/Panel.tsx:144 (Panel)                                                 |    10 |     2 | medium   |
| D25 | A scaled host can put the floating panel offscreen in the fixed-position fallback                                                  | packages/panel/src/ui/place.ts:83 (originOf)                                                |    10 |     2 | medium   |
| D26 | A portaled top-bar control can start dragging the floating panel                                                                   | packages/panel/src/ui/place.ts:189 (usePlace)                                               |    10 |     1 | medium   |
| D27 | The mix picker describes a nonzero submillisecond grid as zero milliseconds                                                        | packages/panel/src/ui/time.ts:21 (gridText)                                                 |    10 |     2 | low      |
| D28 | A failed seek send leaves the scrubber showing a time the page never reached                                                       | packages/panel/src/ui/Clock.tsx:57 (useScrub)                                               |    10 |     2 | medium   |
| D29 | A floating panel shown over a modal dialog can be visible but unusable                                                             | packages/panel/src/ui/Panel.tsx:167 (Panel)                                                 |    11 |     1 | medium   |
| D30 | The picked mix's grid menu can change other mixes when the clock is held                                                           | packages/panel/src/ui/Clock.tsx:182 (GridSelect)                                            |    12 |     1 | medium   |
| D31 | A newer panel offers grid edits for older mixes that cannot accept them                                                            | packages/panel/src/ui/Clock.tsx:180 (GridSelect)                                            |    12 |     1 | low      |
| D32 | The floating pill and toolbar block pinch zoom that starts on their controls                                                       | packages/panel/src/ui/panel.css:37 (.bp-pill), packages/panel/src/ui/panel.css:63 (.bp-bar) |    12 |     1 | low      |
| D33 | A mobile keyboard can cover the floating panel's scrollable results                                                                | packages/panel/src/ui/panel.css:48 (.bp-window)                                             |    12 |     1 | medium   |
| D34 | A renewed wire can leave the previous page's held clock active                                                                     | packages/panel/src/ui/Panel.tsx:119 (Panel)                                                 |    13 |     1 | medium   |
| D35 | The history note keeps showing the old duration after the mix shortens its history                                                 | packages/panel/src/ui/Panel.tsx:285 (Notes)                                                 |    14 |     1 | low      |
| D36 | A dropped mix's own grid is described as a shared transport grid                                                                   | packages/panel/src/ui/Clock.tsx:188 (GridSelect)                                            |    14 |     3 | low      |
| D37 | Detaching the panel during a drag can leave all future drags blocked                                                               | packages/panel/src/ui/place.ts:211 (usePlace)                                               |    14 |     2 | medium   |
| D38 | Changing the grid through an older agent can change every mix on the transport                                                     | packages/panel/src/ui/Clock.tsx:187 (GridSelect)                                            |    15 |     1 | medium   |
| D39 | Opening a modal discards the floating window's manual resize                                                                       | packages/panel/src/ui/Panel.tsx:197 (Panel)                                                 |    15 |     1 | medium   |
| D40 | A source change can send a command based on the previous page's selection                                                          | packages/panel/src/ui/Panel.tsx:189 (Panel)                                                 |    16 |     1 | medium   |
| D41 | Moving the panel host can leave the floating panel outside the top layer                                                           | packages/panel/src/ui/place.ts:147 (usePlace)                                               |    16 |     1 | medium   |
| D42 | A custom switch in the top bar loses its click to panel dragging                                                                   | packages/panel/src/ui/place.ts:221 (usePlace drag)                                          |    16 |     3 | medium   |
| D43 | Entering fullscreen can cover an already-open floating panel                                                                       | packages/panel/src/ui/place.ts:146 (usePlace)                                               |    17 |     3 | medium   |
| D44 | The hold button stays enabled for a dropped mix whose clock cannot be held                                                         | packages/panel/src/ui/Clock.tsx:107 (Clock)                                                 |    17 |     1 | medium   |
| D45 | The grid menu queues an invisible edit on a clock held elsewhere                                                                   | packages/panel/src/ui/Clock.tsx:195 (GridSelect)                                            |    17 |     1 | medium   |
| D46 | A batched connection renewal loses the outline for the row still under the pointer                                                 | packages/panel/src/ui/Panel.tsx:169 (Panel)                                                 |    20 |     1 | low      |
| D47 | Two hold-button presses before the first response both ask to hold, so the second press does not release                           | packages/panel/src/ui/Clock.tsx:110 (Clock)                                                 |    20 |     1 | medium   |
