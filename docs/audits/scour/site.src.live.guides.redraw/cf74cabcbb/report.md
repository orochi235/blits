# site.src.live.guides.redraw: saturation

Repeated blind reviews of the area `site.src.live.guides.redraw` (7 files, 915 lines) at the frozen commit
`cf74cabcbb`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (17.2%). The next defect should cost about $0.13. `skulkr scour report site.src.live.guides.redraw` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.23 |    $0.02 |     2.0 |
|   2 | codex  |        8 |   4 |       14 |  10 |   4 |       20.3 |    6.3 |    30.9% | $0.23 |    $0.03 |     2.2 |
|   3 | codex  |       10 |   4 |       18 |  10 |   6 |       23.6 |    5.6 |    22.3% | $0.24 |    $0.04 |     2.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       30 |       35.4 |    5.4 |    17.2% |       – |
| all sources | Chao2     |         6 |       30 |        3.0 |    5.4 |    17.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                  | where                                                         | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------|---------------------------------------------------------------|------:|------:|----------|
| D1  | Scrubbing before Data loaded leaves the action disabled on the earlier timeline                         | site/src/live/guides/in-order.ts:132 (onLoad)                 |     – |     0 | medium   |
| D2  | The in-order scrubber moves while paused but the report stays on the old frame                          | site/src/live/guides/in-order.ts:138 (onInput)                |     – |     0 | medium   |
| D3  | The in-order demo creates a separate frame-time origin                                                  | site/src/live/guides/in-order.ts:157 (demo frame callback)    |     – |     0 | low      |
| D4  | A seek into an older React card lift reports resting                                                    | site/src/live/guides/react-stage.tsx:118 (Card)               |     – |     0 | medium   |
| D5  | An animated Three mesh can retain its hover glow after moving away from a stationary pointer            | site/src/live/guides/three.ts:161 (point)                     |     – |     0 | medium   |
| D6  | Three resizes its drawing buffer every frame after the device pixel ratio changes                       | site/src/live/guides/three.ts:258 (demo frame callback)       |     – |     0 | medium   |
| D7  | A failed WebGL initialization leaves the Three guide without a working demo or cleanup                  | site/src/live/guides/three.ts:99 (demo setup)                 |     – |     0 | medium   |
| D8  | The initial breathing fade can be skipped on a page that has been open.                                 | site/src/live/guides/react-stage.tsx:163 (Breathe)            |     – |     0 | medium   |
| D9  | A new onFrame callback can leave a card stuck with its old lift label.                                  | site/src/live/guides/react-stage.tsx:70 (StageProvider)       |     – |     0 | low      |
| D10 | The resize check can skip initial Three.js sizing.                                                      | site/src/live/guides/three.ts:258 (demo frame callback)       |     – |     0 | medium   |
| D11 | Re-entering a card during its hover fade makes it overshoot the hovered pose.                           | site/src/live/guides/react-stage.tsx:128 (Card)               |     – |     0 | low      |
| D12 | The panel can raycast through pointer positions outside the canvas.                                     | site/src/live/guides/three.ts:150 (under)                     |     – |     0 | low      |
| D13 | Seeking across Stop breathing leaves the toggle out of sync with the effect.                            | site/src/live/guides/react-stage.tsx:170 (BreatheSwitch)      |     2 |     1 | medium   |
| D14 | Animated instances can move outside the bounds Three.js uses for picking.                               | site/src/live/guides/three.ts:255 (demo frame callback)       |     – |     0 | low      |
| D15 | The scrubber offers times outside the history the mix still retains.                                    | site/src/live/guides/in-order.ts:180 (demo frame)             |     – |     0 | medium   |
| D16 | Restarting breathing before its fade ends leaves two breathing voices active.                           | site/src/live/guides/react-stage.tsx:184 (Breathe)            |     – |     0 | low      |
| D17 | Tracking cleanup leaves the card's transform applied to the element.                                    | site/src/live/guides/react-stage.tsx:83 (StageProvider)       |     – |     0 | low      |
| D18 | A Three panel seek can leave glows from the previous state lit.                                         | site/src/live/guides/three.ts:164 (hover)                     |     – |     0 | medium   |
| D19 | A glow can return after the pointer leaves during blur settling.                                        | site/src/live/guides/three.ts:167 (hover)                     |     – |     0 | medium   |
| D20 | Resizing the page while the stage is paused stretches the Three canvas.                                 | site/src/live/guides/three.ts:265 (demo frame)                |     1 |     1 | low      |
| D21 | Seeking through the panel while paused leaves the previous pose on screen.                              | site/src/live/guides/react-stage.tsx:62 (StageProvider)       |     – |     0 | medium   |
| D22 | The scrubber cannot seek exactly to the latest displayed time                                           | site/src/live/guides/in-order.ts:94 (demo setup)              |     – |     0 | low      |
| D23 | A zero-width canvas installs a degenerate camera projection                                             | site/src/live/guides/three-fit.ts:19 (createFit)              |     – |     0 | low      |
| D24 | Moving meshes can fork the recorded run immediately after a seek                                        | site/src/live/guides/three.ts:268 (draw frame)                |     1 |     3 | medium   |
| D25 | The first Three frame starts at an arbitrary point in the motion                                        | site/src/live/guides/three.ts:137 (demo setup)                |     – |     0 | medium   |
| D26 | Stopping one Three scene clears another scene's picking hooks                                           | site/src/live/guides/three.ts:229 (demo teardown)             |     3 |     1 | low      |
| D27 | An interrupted slider gesture can leave the sequence permanently held.                                  | site/src/live/guides/in-order.ts:170 (onRelease registration) |     – |     0 | medium   |
| D28 | Restarting the Three demo leaves old WebGL contexts alive until browser collection.                     | site/src/live/guides/three.ts:128 (renderer cleanup)          |     – |     0 | low      |
| D29 | A pending redraw can still draw after teardown.                                                         | site/src/live/guides/redraw.ts:6 (redraws)                    |     1 |     1 | low      |
| D30 | A sparse instance list can make one instance read another instance’s pose.                              | site/src/live/guides/three-render.ts:80 (drawThree)           |     1 |     3 | low      |
| D31 | Returning to the React demo can restore hover on a card the pointer has already left.                   | site/src/live/guides/react-stage.tsx:156 (Card)               |     1 |     2 | medium   |
| D32 | Stopping the React guide leaves its readouts in the host.                                               | site/src/live/guides/react.ts:29 (run)                        |     1 |     2 | low      |
| D33 | Stopping the in-order guide leaves its report and inert controls in the host.                           | site/src/live/guides/in-order.ts:103 (demo setup)             |     1 |     2 | low      |
| D34 | A React card can stay raised after seeking back to its old hover.                                       | site/src/live/guides/react-stage.tsx:141 (Card)               |     1 |     2 | medium   |
| D35 | The Three.js guide can retain a historical hover after playback resumes.                                | site/src/live/guides/three.ts:139 (hover seek handling)       |     1 |     2 | medium   |
| D36 | After a new announcement discards the recorded future, the scrubber still offers those discarded times. | site/src/live/guides/in-order.ts:163 (refresh)                |     1 |     1 | low      |
| D37 | A redraw request made after stop can still schedule work.                                               | site/src/live/guides/redraw.ts:6 (redraws)                    |     2 |     2 | low      |
| D38 | The paused Three canvas fails to update when the device pixel ratio changes.                            | site/src/live/guides/three.ts:249 (demo resize observer)      |     2 |     1 | low      |
| D39 | An out-of-band redraw can make the React stage draw twice in one animation frame.                       | site/src/live/guides/react-stage.tsx:71 (StageProvider)       |     2 |     1 | low      |
| D40 | Paused React cards stop redrawing after the first edit.                                                 | site/src/live/guides/react-stage.tsx:71 (StageProvider)       |     3 |     1 | medium   |
| D41 | A hover glow restored by seeking can escape the fade when the window loses focus.                       | site/src/live/guides/three.ts:177 (window blur handler)       |     3 |     1 | medium   |
| D42 | The React guide describes a completion callback that the live card does not use.                        | site/src/live/guides/react-stage.tsx:126 (Card)               |     3 |     1 | low      |
