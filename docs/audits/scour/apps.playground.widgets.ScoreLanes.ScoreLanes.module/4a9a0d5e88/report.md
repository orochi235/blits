# apps.playground.widgets.ScoreLanes.ScoreLanes.module: saturation

Repeated blind reviews of the area `apps.playground.widgets.ScoreLanes.ScoreLanes.module` (7 files, 998 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.96). The next defect should cost about $0.31. `skulkr ledger report apps.playground.widgets.ScoreLanes.ScoreLanes.module` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       12 |  12 |       12 |  12 |   0 |          – |      – |        – | $0.21 |    $0.02 |     1.9 |
|   2 | codex  |       11 |   4 |       16 |   8 |   8 |       18.0 |    2.0 |    11.1% | $0.16 |    $0.02 |     1.5 |
|   3 | codex  |       12 |   2 |       18 |   8 |   2 |       28.7 |   10.7 |    17.8% | $0.22 |    $0.03 |     1.9 |
|   4 | codex  |       12 |   0 |       18 |   6 |   3 |       22.5 |    4.5 |     9.6% | $0.14 |    $0.04 |     1.6 |
|   5 | codex  |       10 |   1 |       19 |   6 |   4 |       22.6 |    3.6 |     7.9% | $0.19 |    $0.05 |     1.6 |
|   6 | codex  |       10 |  10 |       29 |  16 |   4 |       55.7 |   26.7 |    21.7% | $0.38 |    $0.04 |     2.9 |
|   7 | codex  |        8 |   0 |       29 |   8 |  12 |       31.3 |    2.3 |     7.1% | $0.27 |    $0.05 |     1.8 |
|   8 | codex  |        7 |   0 |       29 |   7 |   7 |       32.1 |    3.1 |     6.6% | $0.29 |    $0.06 |     2.0 |
|   9 | codex  |        8 |   2 |       31 |   8 |   7 |       35.1 |    4.1 |     7.2% | $0.32 |    $0.07 |     2.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |       12 |       12.5 |    0.5 |     2.9% |       – |
| all sources | Chao2     |         9 |       31 |        9.0 |    4.1 |     7.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                           | where                                                                                    | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Fade sliders announce a maximum below their current value                                                                        | apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:211 (ClipLane)                       |     1 |     5 | medium   |
| D2  | The passes slider can report a value below its minimum or no numeric value                                                       | apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:244 (ClipLane)                       |     1 |     5 | medium   |
| D3  | A header offers a fold button even when folding is unavailable                                                                   | apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:75 (HeaderLane)                    |     1 |     5 | low      |
| D4  | A clip starting after the visible range still puts an end handle on the viewport edge                                            | apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:234 (ClipLane)                       |     1 |     1 | medium   |
| D5  | The fade-out handle covers the fade-in handle when the fades meet                                                                | apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:217 (ClipLane)                       |     1 |     2 | medium   |
| D6  | Clicking the end-loop button does not end the loop                                                                               | apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:264 (ClipLane)                       |     1 |     2 | medium   |
| D7  | A hit exactly at the viewport end disappears from clip lanes                                                                     | apps/playground/src/widgets/ScoreLanes/Marks.tsx:38 (tickTimes)                          |     1 |     5 | low      |
| D8  | Multi-hit loops lose visible notches before the pass limit                                                                       | apps/playground/src/widgets/ScoreLanes/Marks.tsx:38 (tickTimes)                          |     1 |     5 | medium   |
| D9  | Coincident hits produce duplicate React keys                                                                                     | apps/playground/src/widgets/ScoreLanes/Marks.tsx:56 (Notches)                            |     1 |     5 | low      |
| D10 | Gradient thinning can discard the final color sample                                                                             | apps/playground/src/widgets/ScoreLanes/track.ts:20 (stops)                               |     1 |     5 | low      |
| D11 | The center of a skipped clip does not respond to selection                                                                       | apps/playground/src/widgets/ScoreLanes/ScoreLanes.module.css:214 (.skipped)              |     1 |     5 | medium   |
| D12 | Played translucent track colors are composited twice                                                                             | apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx:81 (TrackLayers)                  |     1 |     3 | low      |
| D13 | The pass handle intercepts interaction with the zero-length fade-out handle.                                                     | apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:235 (ClipLane)                       |     2 |     2 | medium   |
| D14 | Repeated inner-mark labels produce duplicate React keys.                                                                         | apps/playground/src/widgets/ScoreLanes/Marks.tsx:56 (InnerMarks)                         |     2 |     1 | low      |
| D15 | A lane stretches a recorded track to the current view duration.                                                                  | apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx:30 (TrackLayers)                  |     2 |     1 | medium   |
| D16 | A large sampled track can cause rendering to fail.                                                                               | apps/playground/src/widgets/ScoreLanes/track.ts:27 (spread)                              |     2 |     1 | low      |
| D17 | A skipped clip still displays its solo channel trace                                                                             | apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:117 (ClipLane)                       |     3 |     1 | medium   |
| D18 | Off-score headers can be selected only with a pointer                                                                            | apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:90 (HeaderLane)                    |     3 |     2 | medium   |
| D19 | The loop-end slider appears active even when the loop end cannot be edited.                                                      | apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:234 (ClipLane)                       |     5 |     1 | low      |
| D20 | Gradient thinning can discard the final color sample                                                                             | apps/playground/src/widgets/ScoreLanes/track.ts:20 (stops)                               |     – |     0 | medium   |
| D21 | Played translucent track colors are composited twice                                                                             | apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx:81 (TrackLayers)                  |     – |     0 | medium   |
| D22 | A lane stretches a recorded track to the current view duration.                                                                  | apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx:30 (TrackLayers)                  |     – |     0 | medium   |
| D23 | A large sampled track can cause rendering to fail.                                                                               | apps/playground/src/widgets/ScoreLanes/track.ts:27 (spread)                              |     – |     0 | low      |
| D24 | Weight fills bridge gaps and can cover the wrong part of the lane                                                                | apps/playground/src/widgets/ScoreLanes/track.ts:67 (area)                                |     – |     0 | low      |
| D25 | Normalizing large finite channel values can create a gap                                                                         | apps/playground/src/widgets/ScoreLanes/track.ts:31 (spread)                              |     – |     0 | low      |
| D26 | Isolated valid channel samples disappear from the curve                                                                          | apps/playground/src/widgets/ScoreLanes/track.ts:50 (curve)                               |     – |     0 | low      |
| D27 | The ruler clips its last label when the duration lands on a tick                                                                 | apps/playground/src/widgets/ScoreLanes/Ruler.tsx:45 (Ruler)                              |     – |     0 | low      |
| D28 | Collapsing the score hides announced marks                                                                                       | apps/playground/src/widgets/ScoreLanes/Strips.tsx:58 (Strips)                            |     – |     0 | medium   |
| D29 | The closed score mixes scrub input from multiple fingers.                                                                        | apps/playground/src/widgets/ScoreLanes/Strips.tsx:39 (Strips)                            |     – |     0 | medium   |
| D30 | The ruler can expose a value above its ARIA maximum.                                                                             | apps/playground/src/widgets/ScoreLanes/Ruler.tsx:38 (Ruler)                              |     – |     0 | medium   |
| D31 | A skipped clip looks played when the lanes are closed.                                                                           | apps/playground/src/widgets/ScoreLanes/Strips.tsx:80 (Strips)                            |     – |     0 | medium   |
| D32 | The collapsed scrubber ignores the pointer's release coordinate.                                                                 | apps/playground/src/widgets/ScoreLanes/Strips.tsx:45 (Strips)                            |     – |     0 | low      |
| D33 | The ruler's playhead disappears when its position exceeds the score duration.                                                    | apps/playground/src/widgets/ScoreLanes/Ruler.tsx:38 (Ruler)                              |     – |     0 | medium   |
| D34 | Secondary mouse clicks seek the closed score.                                                                                    | apps/playground/src/widgets/ScoreLanes/Strips.tsx:39 (Strips)                            |     – |     0 | low      |
| D35 | Browser panning can cancel a touch scrub on the closed score.                                                                    | apps/playground/src/widgets/ScoreLanes/Strips.tsx:35 (Strips)                            |     – |     0 | medium   |
| D36 | Closing the lanes removes the extent and fades of unsampled headers.                                                             | apps/playground/src/widgets/ScoreLanes/Strips.tsx:80 (Strips)                            |     – |     0 | medium   |
| D37 | The collapsed playhead disappears when the score duration shrinks past it.                                                       | apps/playground/src/widgets/ScoreLanes/Strips.tsx:87 (Strips)                            |     – |     0 | low      |
| D38 | Ruler arrow keys scrub and scroll the page together                                                                              | apps/playground/src/widgets/ScoreLanes/Ruler.tsx:38 (Ruler)                              |     6 |     4 | medium   |
| D39 | Group headings can paint over their status and timeline                                                                          | apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:96 (HeaderLane)                    |     6 |     4 | medium   |
| D40 | Secondary-button presses change the selected group                                                                               | apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:48 (HeaderLane)                    |     6 |     4 | low      |
| D41 | Group selection buttons ignore assistive click activation                                                                        | apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:102 (HeaderLane)                   |     6 |     3 | medium   |
| D42 | Adding two announcements puts both names on top of each other                                                                    | apps/playground/src/widgets/ScoreLanes/Marks.tsx:21 (MarkLines)                          |     6 |     4 | medium   |
| D43 | A mark at the left edge can lose the beginning of its name                                                                       | apps/playground/src/widgets/ScoreLanes/Marks.tsx:21 (MarkLines)                          |     6 |     2 | low      |
| D44 | Hit notches stop after 200 passes even when more hits fit on screen                                                              | apps/playground/src/widgets/ScoreLanes/Marks.tsx:44 (tickTimes)                          |     6 |     2 | low      |
| D45 | Color track thinning can erase brief changes already captured by the recorder                                                    | apps/playground/src/widgets/ScoreLanes/track.ts:20 (stops)                               |     6 |     4 | medium   |
| D46 | Collapsed strips can keep showing the old timing after an edit                                                                   | apps/playground/src/widgets/ScoreLanes/Strips.tsx:104 (Strips)                           |     6 |     3 | medium   |
| D47 | A group at the score endpoint has no usable selection bar                                                                        | apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:43 (HeaderLane)                    |     6 |     2 | low      |
| D48 | Dragging a link from a group bar can be canceled by touch scrolling because the bar is not covered by the touch-action selectors | apps/playground/src/widgets/ScoreLanes/ScoreLanes.module.css:30 (touch-action selectors) |     9 |     1 | low      |
| D49 | Coincident inner marks in a clip lane print their names on top of each other                                                     | apps/playground/src/widgets/ScoreLanes/Marks.tsx:96 (InnerMarks)                         |     9 |     1 | medium   |
