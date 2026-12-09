# site.src.live.guides.react-stage: saturation

Repeated blind reviews of the area `site.src.live.guides.react-stage` (6 files, 989 lines) at the frozen commit
`a95e75baf6`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (14.6%). The next defect should cost about $0.32. `skulkr scour report site.src.live.guides.react-stage` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.43 |    $0.06 |     2.5 |
|   2 | codex  |        5 |   2 |        9 |   6 |   3 |       12.0 |    3.0 |    25.0% | $0.44 |    $0.10 |     2.7 |
|   3 | codex  |        7 |   2 |       11 |   5 |   4 |       13.1 |    2.1 |    14.6% | $0.41 |    $0.12 |     2.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       11 |       13.1 |    2.1 |    14.6% |       – |
| all sources | Chao2     |         3 |       11 |        3.0 |    2.1 |    14.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                  | where                                                         | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------|---------------------------------------------------------------|------:|------:|----------|
| D1  | Scrubbing before Data loaded leaves the action disabled on the earlier timeline                         | site/src/live/guides/in-order.ts:132 (onLoad)                 |     – |     0 | medium   |
| D2  | The in-order scrubber moves while paused but the report stays on the old frame                          | site/src/live/guides/in-order.ts:138 (onInput)                |     3 |     1 | medium   |
| D3  | The in-order demo creates a separate frame-time origin                                                  | site/src/live/guides/in-order.ts:157 (demo frame callback)    |     – |     0 | low      |
| D4  | A seek into an older React card lift reports resting                                                    | site/src/live/guides/react-stage.tsx:118 (Card)               |     – |     0 | medium   |
| D5  | The initial breathing fade can be skipped on a page that has been open.                                 | site/src/live/guides/react-stage.tsx:163 (Breathe)            |     – |     0 | medium   |
| D6  | A new onFrame callback can leave a card stuck with its old lift label.                                  | site/src/live/guides/react-stage.tsx:70 (StageProvider)       |     – |     0 | low      |
| D7  | Re-entering a card during its hover fade makes it overshoot the hovered pose.                           | site/src/live/guides/react-stage.tsx:128 (Card)               |     – |     0 | low      |
| D8  | Seeking across Stop breathing leaves the toggle out of sync with the effect.                            | site/src/live/guides/react-stage.tsx:170 (BreatheSwitch)      |     1 |     2 | medium   |
| D9  | The scrubber offers times outside the history the mix still retains.                                    | site/src/live/guides/in-order.ts:180 (demo frame)             |     – |     0 | medium   |
| D10 | Restarting breathing before its fade ends leaves two breathing voices active.                           | site/src/live/guides/react-stage.tsx:184 (Breathe)            |     – |     0 | low      |
| D11 | Tracking cleanup leaves the card's transform applied to the element.                                    | site/src/live/guides/react-stage.tsx:83 (StageProvider)       |     – |     0 | low      |
| D12 | Seeking through the panel while paused leaves the previous pose on screen.                              | site/src/live/guides/react-stage.tsx:62 (StageProvider)       |     – |     0 | medium   |
| D13 | The scrubber cannot seek exactly to the latest displayed time                                           | site/src/live/guides/in-order.ts:94 (demo setup)              |     – |     0 | low      |
| D14 | An interrupted slider gesture can leave the sequence permanently held.                                  | site/src/live/guides/in-order.ts:170 (onRelease registration) |     2 |     1 | medium   |
| D15 | A pending redraw can still draw after teardown.                                                         | site/src/live/guides/redraw.ts:6 (redraws)                    |     – |     0 | low      |
| D16 | Returning to the React demo can restore hover on a card the pointer has already left.                   | site/src/live/guides/react-stage.tsx:156 (Card)               |     – |     0 | medium   |
| D17 | Stopping the React guide leaves its readouts in the host.                                               | site/src/live/guides/react.ts:29 (run)                        |     – |     0 | low      |
| D18 | Stopping the in-order guide leaves its report and inert controls in the host.                           | site/src/live/guides/in-order.ts:103 (demo setup)             |     – |     0 | low      |
| D19 | A React card can stay raised after seeking back to its old hover.                                       | site/src/live/guides/react-stage.tsx:141 (Card)               |     – |     0 | medium   |
| D20 | After a new announcement discards the recorded future, the scrubber still offers those discarded times. | site/src/live/guides/in-order.ts:163 (refresh)                |     – |     0 | low      |
| D21 | A redraw request made after stop can still schedule work.                                               | site/src/live/guides/redraw.ts:6 (redraws)                    |     – |     0 | low      |
| D22 | An out-of-band redraw can make the React stage draw twice in one animation frame.                       | site/src/live/guides/react-stage.tsx:71 (StageProvider)       |     – |     0 | low      |
| D23 | Paused React cards stop redrawing after the first edit.                                                 | site/src/live/guides/react-stage.tsx:71 (StageProvider)       |     – |     0 | medium   |
| D24 | The React guide describes a completion callback that the live card does not use.                        | site/src/live/guides/react-stage.tsx:126 (Card)               |     – |     0 | low      |
| D25 | The panel button can keep offering to open an already mounted panel                                     | site/src/live/guides/debugging.ts:141 (demo setup)            |     – |     0 | low      |
| D26 | The debugging readout clips its weight column on narrow screens.                                        | site/src/live/guides/debugging.ts:154 (demo frame)            |     – |     0 | medium   |
| D27 | A mix wake restarts the frame-loop ticker while the demo is hidden or paused                            | site/src/live/guides/frame-loop.ts:83 (run)                   |     1 |     3 | medium   |
| D28 | Stopping the frame-loop demo leaves its controls operational                                            | site/src/live/guides/frame-loop.ts:209 (run)                  |     1 |     2 | low      |
| D29 | Stopping the debugging demo leaves its lamps and controls in the root                                   | site/src/live/guides/debugging.ts:59 (demo setup)             |     1 |     2 | low      |
| D30 | A panel seek while paused leaves the debugging guide's lamps and readout stale                          | site/src/live/guides/debugging.ts:146 (demo setup)            |     1 |     3 | medium   |
| D31 | A hovered card stays raised when the React demo settles on blur                                         | site/src/live/guides/react-stage.tsx:92 (StageProvider)       |     1 |     2 | low      |
| D32 | Drawing a React frame can record a hover fade                                                           | site/src/live/guides/react-stage.tsx:181 (Card)               |     1 |     1 | low      |
| D33 | The frame-loop demo animates without honoring the reader's prefers-reduced-motion setting               | site/src/live/guides/frame-loop.ts:64 (run)                   |     2 |     1 | medium   |
| D34 | Raising a card moves its hover hit area out from under the pointer, so the hover can drop or flicker    | site/src/live/guides/react-stage.tsx:193 (Card)               |     3 |     1 | medium   |
