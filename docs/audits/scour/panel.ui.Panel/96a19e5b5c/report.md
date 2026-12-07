# panel.ui.Panel: saturation

Repeated blind reviews of the area `panel.ui.Panel` (5 files, 600 lines) at the frozen commit
`96a19e5b5c`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (15.8%). The next defect should cost about $0.12. `skulkr scour report panel.ui.Panel` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.19 |    $0.02 |     1.8 |
|   2 | codex  |       12 |   4 |       14 |   6 |   8 |       15.1 |    1.1 |     7.4% | $0.27 |    $0.03 |     2.2 |
|   3 | codex  |        9 |   2 |       16 |   7 |   3 |       21.4 |    5.4 |    15.8% | $0.19 |    $0.04 |     1.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       16 |       21.4 |    5.4 |    15.8% |       – |
| all sources | Chao2     |         3 |       16 |        3.0 |    5.4 |    15.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                            | where                                          | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------|------------------------------------------------|------:|------:|----------|
| D1  | Filtering out a hovered subject leaves its outline on the page                                    | packages/panel/src/ui/Panel.tsx:118 (Panel)    |     – |     0 | medium   |
| D2  | Collapsing or unmounting the panel can leave a subject outlined                                   | packages/panel/src/ui/Panel.tsx:117 (Panel)    |     – |     0 | medium   |
| D3  | The rate menu misrepresents supported rates outside its presets                                   | packages/panel/src/ui/Panel.tsx:275 (Panel)    |     – |     0 | medium   |
| D4  | Switching between independently held clocks keeps the old scrub maximum                           | packages/panel/src/ui/Panel.tsx:162 (Panel)    |     1 |     1 | medium   |
| D5  | Replacing the source can plot samples from the previous page                                      | packages/panel/src/ui/Panel.tsx:129 (Panel)    |     – |     0 | medium   |
| D6  | Narrowing the viewport can strand both panel drag handles and controls                            | packages/panel/src/ui/Panel.tsx:110 (Panel)    |     – |     0 | medium   |
| D7  | Simultaneous touches fight over the panel's position                                              | packages/panel/src/ui/Panel.tsx:175 (Panel)    |     – |     0 | low      |
| D8  | Step is enabled before an unsynced mix can step                                                   | packages/panel/src/ui/Panel.tsx:208 (Panel)    |     – |     0 | medium   |
| D9  | Dragging the floating panel too far right can hide its open and collapse buttons.                 | packages/panel/src/ui/Panel.tsx:93 (onScreen)  |     – |     0 | medium   |
| D10 | An older clock update can overwrite the displayed position of a pending scrub.                    | packages/panel/src/ui/Panel.tsx:127 (Panel)    |     – |     0 | medium   |
| D11 | When the last mix disappears, the panel no longer lets the user cancel an armed picker.           | packages/panel/src/ui/Panel.tsx:299 (Panel)    |     – |     0 | low      |
| D12 | The circles button can block the refresh needed to discover a newly bounded voice.                | packages/panel/src/ui/Panel.tsx:339 (Panel)    |     – |     0 | low      |
| D13 | Selecting another subject can briefly plot the previous subject's samples.                        | packages/panel/src/ui/Panel.tsx:143 (Panel)    |     – |     0 | low      |
| D14 | Replacing the source can leave the previous source's subjects in the panel.                       | packages/panel/src/ui/Panel.tsx:129 (Panel)    |     – |     0 | medium   |
| D15 | The circles toggle offers an overlay for finder bounds it cannot draw.                            | packages/panel/src/ui/Panel.tsx:339 (Panel)    |     – |     0 | low      |
| D16 | A seek can discard the latest reachable scrub endpoint.                                           | packages/panel/src/ui/Panel.tsx:148 (Panel)    |     – |     0 | low      |
| D17 | Clock controls can issue commands for the newly selected mix using the previous mix's hold state. | packages/panel/src/ui/Panel.tsx:59 (Panel)     |     1 |     3 | medium   |
| D18 | One viewer can acknowledge another viewer's pending seek.                                         | packages/panel/src/ui/Clock.tsx:36 (useScrub)  |     1 |     3 | medium   |
| D19 | Removing a drag surface during a drag can disable subsequent drags.                               | packages/panel/src/ui/place.ts:107 (usePlace)  |     1 |     3 | medium   |
| D20 | Resizing the viewport during a drag can save coordinates clamped to the old viewport.             | packages/panel/src/ui/place.ts:104 (usePlace)  |     1 |     3 | low      |
| D21 | Long mix names can push the collapsed panel's Open button offscreen.                              | packages/panel/src/ui/Panel.tsx:85 (Panel)     |     1 |     3 | medium   |
| D22 | Frame step remains enabled when the mix's own rate prevents stepping.                             | packages/panel/src/ui/Clock.tsx:78 (Clock)     |     1 |     2 | medium   |
| D23 | A touch drag can scroll the page instead of moving the floating panel.                            | packages/panel/src/ui/place.ts:95 (usePlace)   |     1 |     3 | medium   |
| D24 | The subject filter misses Greek labels containing a final sigma.                                  | packages/panel/src/ui/Panel.tsx:25 (Panel)     |     1 |     2 | low      |
| D25 | The floating title bar treats host links as drag handles.                                         | packages/panel/src/ui/place.ts:97 (usePlace)   |     1 |     2 | low      |
| D26 | Opening the pill during a drag can collapse the window again                                      | packages/panel/src/ui/place.ts:103 (usePlace)  |     2 |     1 | low      |
| D27 | Switching sources can send an outline clear to the newly attached page                            | packages/panel/src/ui/Side.tsx:22 (useOutline) |     2 |     1 | low      |
| D28 | Subject filtering misses canonically equivalent labels                                            | packages/panel/src/ui/Panel.tsx:25 (Panel)     |     2 |     1 | low      |
| D29 | A previously acknowledged seek can reappear after the page reconnects                             | packages/panel/src/ui/Clock.tsx:25 (useScrub)  |     2 |     1 | low      |
| D30 | An unanswered seek can survive replacement of the page behind a wire source.                      | packages/panel/src/ui/Clock.tsx:26 (useScrub)  |     3 |     1 | medium   |
| D31 | Picking a new subject can leave the previous subject's weights visible.                           | packages/panel/src/ui/state.ts:46 (reduce)     |     3 |     1 | low      |
