# panel.ui.Panel: saturation

Repeated blind reviews of the area `panel.ui.Panel` (5 files, 600 lines) at the frozen commit
`96a19e5b5c`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Stopped: D53 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.16. `skulkr scour report panel.ui.Panel` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |   9 |       10 |  10 |   0 |          – |      – |        – | $0.19 |    $0.02 |     1.8 |
|   2 | codex  |       12 |   4 |       14 |   6 |   8 |       15.1 |    1.1 |     7.4% | $0.27 |    $0.03 |     2.2 |
|   3 | codex  |        9 |   2 |       16 |   7 |   3 |       21.4 |    5.4 |    15.8% | $0.19 |    $0.04 |     1.5 |
|   4 | codex  |        4 |   4 |       20 |  11 |   3 |       35.1 |   15.1 |    26.6% | $0.39 |    $0.05 |     1.8 |
|   5 | codex  |        7 |   5 |       25 |  14 |   5 |       40.7 |   15.7 |    28.3% | $0.35 |    $0.06 |     1.5 |
|   6 | codex  |        5 |   2 |       27 |  14 |   6 |       40.6 |   13.6 |    25.4% | $0.32 |    $0.06 |     2.1 |
|   7 | codex  |        7 |   2 |       29 |  15 |   4 |       53.1 |   24.1 |    25.5% | $0.37 |    $0.07 |     2.0 |
|   8 | codex  |        5 |   2 |       31 |  17 |   3 |       73.1 |   42.1 |    27.4% | $0.35 |    $0.08 |     1.7 |
|   9 | codex  |        8 |   6 |       37 |  23 |   3 |      115.4 |   78.4 |    34.3% | $0.42 |    $0.08 |     2.3 |
|  10 | codex  |        7 |   2 |       40 |  22 |   7 |       71.1 |   31.1 |    28.5% | $0.41 |    $0.08 |     1.8 |
|  11 | codex  |        9 |   5 |       45 |  25 |   7 |       85.6 |   40.6 |    29.2% | $0.41 |    $0.08 |     2.2 |
|  12 | codex  |        6 |   1 |       46 |  25 |   6 |       93.7 |   47.7 |    27.9% | $0.41 |    $0.09 |     1.6 |
|  13 | codex  |        7 |   2 |       48 |  27 |   5 |      115.3 |   67.3 |    28.5% | $0.40 |    $0.09 |     2.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       17 |       37.0 |   20.0 |    27.5% |       – |
| all sources | Chao2     |        13 |       48 |       13.0 |   67.3 |    28.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                        | where                                                           | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------|------:|------:|----------|
| D1  | Filtering out a hovered subject leaves its outline on the page                                                                                | packages/panel/src/ui/Panel.tsx:118 (Panel)                     |     – |     0 | medium   |
| D2  | Collapsing or unmounting the panel can leave a subject outlined                                                                               | packages/panel/src/ui/Panel.tsx:117 (Panel)                     |     – |     0 | medium   |
| D3  | The rate menu misrepresents supported rates outside its presets                                                                               | packages/panel/src/ui/Panel.tsx:275 (Panel)                     |     – |     0 | medium   |
| D4  | Switching between independently held clocks keeps the old scrub maximum                                                                       | packages/panel/src/ui/Panel.tsx:162 (Panel)                     |     1 |     1 | medium   |
| D5  | Replacing the source can plot samples from the previous page                                                                                  | packages/panel/src/ui/Panel.tsx:129 (Panel)                     |     – |     0 | medium   |
| D6  | Narrowing the viewport can strand both panel drag handles and controls                                                                        | packages/panel/src/ui/Panel.tsx:110 (Panel)                     |     – |     0 | medium   |
| D7  | Simultaneous touches fight over the panel's position                                                                                          | packages/panel/src/ui/Panel.tsx:175 (Panel)                     |     – |     0 | low      |
| D8  | Step is enabled before an unsynced mix can step                                                                                               | packages/panel/src/ui/Panel.tsx:208 (Panel)                     |     – |     0 | medium   |
| D9  | Dragging the floating panel too far right can hide its open and collapse buttons.                                                             | packages/panel/src/ui/Panel.tsx:93 (onScreen)                   |     – |     0 | medium   |
| D10 | An older clock update can overwrite the displayed position of a pending scrub.                                                                | packages/panel/src/ui/Panel.tsx:127 (Panel)                     |    10 |     1 | medium   |
| D11 | When the last mix disappears, the panel no longer lets the user cancel an armed picker.                                                       | packages/panel/src/ui/Panel.tsx:299 (Panel)                     |     – |     0 | low      |
| D12 | The circles button can block the refresh needed to discover a newly bounded voice.                                                            | packages/panel/src/ui/Panel.tsx:339 (Panel)                     |     – |     0 | low      |
| D13 | Selecting another subject can briefly plot the previous subject's samples.                                                                    | packages/panel/src/ui/Panel.tsx:143 (Panel)                     |     – |     0 | low      |
| D14 | Replacing the source can leave the previous source's subjects in the panel.                                                                   | packages/panel/src/ui/Panel.tsx:129 (Panel)                     |     – |     0 | medium   |
| D15 | The circles toggle offers an overlay for finder bounds it cannot draw.                                                                        | packages/panel/src/ui/Panel.tsx:339 (Panel)                     |     – |     0 | low      |
| D16 | A seek can discard the latest reachable scrub endpoint.                                                                                       | packages/panel/src/ui/Panel.tsx:148 (Panel)                     |     – |     0 | low      |
| D17 | Clock controls can issue commands for the newly selected mix using the previous mix's hold state.                                             | packages/panel/src/ui/Panel.tsx:59 (Panel)                      |     1 |     3 | medium   |
| D18 | One viewer can acknowledge another viewer's pending seek.                                                                                     | packages/panel/src/ui/Clock.tsx:36 (useScrub)                   |     1 |     3 | medium   |
| D19 | Removing a drag surface during a drag can disable subsequent drags.                                                                           | packages/panel/src/ui/place.ts:107 (usePlace)                   |     1 |     3 | medium   |
| D20 | Resizing the viewport during a drag can save coordinates clamped to the old viewport.                                                         | packages/panel/src/ui/place.ts:104 (usePlace)                   |     1 |     3 | low      |
| D21 | Long mix names can push the collapsed panel's Open button offscreen.                                                                          | packages/panel/src/ui/Panel.tsx:85 (Panel)                      |     1 |     3 | medium   |
| D22 | Frame step remains enabled when the mix's own rate prevents stepping.                                                                         | packages/panel/src/ui/Clock.tsx:78 (Clock)                      |     1 |     2 | medium   |
| D23 | A touch drag can scroll the page instead of moving the floating panel.                                                                        | packages/panel/src/ui/place.ts:95 (usePlace)                    |     1 |     3 | medium   |
| D24 | The subject filter misses Greek labels containing a final sigma.                                                                              | packages/panel/src/ui/Panel.tsx:25 (Panel)                      |     1 |     2 | low      |
| D25 | The floating title bar treats host links as drag handles.                                                                                     | packages/panel/src/ui/place.ts:97 (usePlace)                    |     1 |     2 | low      |
| D26 | Opening the pill during a drag can collapse the window again                                                                                  | packages/panel/src/ui/place.ts:103 (usePlace)                   |     2 |     1 | low      |
| D27 | Switching sources can send an outline clear to the newly attached page                                                                        | packages/panel/src/ui/Side.tsx:22 (useOutline)                  |     2 |     1 | low      |
| D28 | Subject filtering misses canonically equivalent labels                                                                                        | packages/panel/src/ui/Panel.tsx:25 (Panel)                      |     2 |     1 | low      |
| D29 | A previously acknowledged seek can reappear after the page reconnects                                                                         | packages/panel/src/ui/Clock.tsx:25 (useScrub)                   |     2 |     1 | low      |
| D30 | An unanswered seek can survive replacement of the page behind a wire source.                                                                  | packages/panel/src/ui/Clock.tsx:26 (useScrub)                   |     3 |     1 | medium   |
| D31 | Picking a new subject can leave the previous subject's weights visible.                                                                       | packages/panel/src/ui/state.ts:46 (reduce)                      |     3 |     1 | low      |
| D32 | A long mix name can push toolbar controls outside the panel                                                                                   | packages/panel/src/ui/panel.css:42 (.bp-bar)                    |     – |     0 | medium   |
| D33 | The fixed sidebar can consume the entire width of a docked panel                                                                              | packages/panel/src/ui/panel.css:106 (.bp-side)                  |     – |     0 | medium   |
| D34 | The floating window can open with its collapse control and resize grip offscreen                                                              | packages/panel/src/ui/panel.css:30 (.bp-window)                 |     – |     0 | medium   |
| D35 | Switching mixes that share a held transport drops the forward end of the scrub range                                                          | packages/panel/src/ui/Panel.tsx:59 (Panel)                      |     4 |     5 | medium   |
| D36 | Right and middle mouse buttons start a drag of the floating panel                                                                             | packages/panel/src/ui/place.ts:103 (usePlace)                   |     4 |     4 | low      |
| D37 | Opening the pill mid-drag ends the drag in progress                                                                                           | packages/panel/src/ui/place.ts:100 (usePlace)                   |     4 |     1 | low      |
| D38 | Hovering a subject row shows no outline while page picking is armed                                                                           | packages/panel/src/ui/Side.tsx:81 (Side)                        |     4 |     3 | medium   |
| D39 | One viewer can clear an outline that another viewer is showing for its active subject                                                         | packages/panel/src/ui/Side.tsx:16 (useOutline)                  |     5 |     1 | low      |
| D40 | Collapsing a window that was clamped to the viewport loses the pill's saved position                                                          | packages/panel/src/ui/place.ts:94 (usePlace)                    |     5 |     3 | medium   |
| D41 | When a seek is lost, the scrubber stays pinned to a time the page never reached                                                               | packages/panel/src/ui/Clock.tsx:34 (useScrub)                   |     5 |     1 | medium   |
| D42 | History shorter than half a second is shown as zero seconds                                                                                   | packages/panel/src/ui/Panel.tsx:170 (Notes)                     |     5 |     1 | low      |
| D43 | Case-insensitive subject filtering misses common German labels, such as those with ß, because it does not apply full case folding             | packages/panel/src/ui/Panel.tsx:12 (folded)                     |     5 |     3 | low      |
| D44 | The case-insensitive subject filter misses Turkish labels with dotted or dotless I (İ/ı), because folding does not account for Turkish casing | packages/panel/src/ui/Panel.tsx:12 (folded)                     |     6 |     1 | medium   |
| D45 | Unmounting the panel while page picking is armed does not disarm the picker, so the page's next click is still intercepted                    | packages/panel/src/ui/Panel.tsx:81 (Panel subscription cleanup) |     6 |     1 | medium   |
| D46 | The no-history and no-tape notes contradict the held playback rate control                                                                    | packages/panel/src/ui/Panel.tsx:163 (Notes)                     |     7 |     1 | low      |
| D47 | Keyboard focus leaves the panel when it opens or collapses                                                                                    | packages/panel/src/ui/Panel.tsx:104 (Panel)                     |     7 |     1 | low      |
| D48 | Collapsing the window hides the armed picker while it still intercepts page clicks                                                            | packages/panel/src/ui/Panel.tsx:138 (Panel)                     |     8 |     1 | medium   |
| D49 | A hovered row's outline stays at the subject's old position while the subject animates                                                        | packages/panel/src/ui/Side.tsx:81 (Side)                        |     8 |     1 | low      |
| D50 | Right-to-left hosts reverse plan label anchors without reversing their positions                                                              | packages/panel/src/ui/panel.css:1 (:host)                       |     – |     0 | low      |
| D51 | A draw already queued can still run after the panel's subscription is torn down                                                               | packages/panel/src/ui/Panel.tsx:113 (Panel)                     |     9 |     2 | low      |
| D52 | The grid menu applies to a different scope when the clock is held                                                                             | packages/panel/src/ui/Clock.tsx:159 (GridSelect)                |     9 |     3 | medium   |
| D53 | The history note offers stepping while the step button is disabled                                                                            | packages/panel/src/ui/Panel.tsx:219 (Notes)                     |     9 |     5 | low      |
| D54 | A touch interaction clears the outline of a row the mouse is still hovering                                                                   | packages/panel/src/ui/Side.tsx:91 (Side)                        |     9 |     4 | low      |
| D55 | A focusable wrapper element in the host page stops the floating panel from being dragged                                                      | packages/panel/src/ui/place.ts:110 (usePlace)                   |     9 |     4 | medium   |
| D56 | Releasing the drag button can leave the panel following the mouse                                                                             | packages/panel/src/ui/place.ts:121 (usePlace)                   |     9 |     2 | low      |
| D57 | After the panel reconnects to a replacement page, the timeline keeps offering the scrub range from an earlier hold                            | packages/panel/src/ui/Panel.tsx:104 (Panel)                     |    10 |     1 | medium   |
| D58 | Case folding merges dotted and dotless I, so subject search matches distinct Turkish words that should not match                              | packages/panel/src/ui/Panel.tsx:12 (folded)                     |    10 |     3 | medium   |
| D59 | Clock buttons expose their glyphs as accessible names instead of meaningful labels                                                            | packages/panel/src/ui/Clock.tsx:80 (Clock)                      |    11 |     1 | medium   |
| D60 | The panel open/collapse toggle exposes its glyph as its accessible name                                                                       | packages/panel/src/ui/Panel.tsx:147 (Panel)                     |    11 |     1 | medium   |
| D61 | Floating panel placement ignores the visual viewport, so pinch zoom can leave its controls off-screen                                         | packages/panel/src/ui/place.ts:36 (viewport)                    |    11 |     1 | medium   |
| D62 | The grid menu can list two rates whose labels look the same                                                                                   | packages/panel/src/ui/Clock.tsx:179 (GridSelect)                |    11 |     1 | low      |
| D63 | The sidebar does not show the documented bound indicator for finder-bounded voices                                                            | packages/panel/src/ui/Side.tsx:116 (Side)                       |    11 |     1 | low      |
| D64 | A delayed disarm report from an earlier pick clears the panel's ownership of a newer armed pick                                               | packages/panel/src/ui/Panel.tsx:110 (Panel subscription)        |    12 |     1 | medium   |
| D65 | A second wire viewer keeps showing subjects after the mix has been deselected                                                                 | packages/panel/src/ui/state.ts:65 (reduce)                      |    13 |     1 | medium   |
| D66 | A transformed host element can leave the floating window positioned outside the viewport                                                      | packages/panel/src/ui/place.ts:86 (usePlace)                    |    13 |     1 | medium   |
