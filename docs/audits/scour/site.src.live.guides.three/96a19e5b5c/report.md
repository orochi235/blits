# site.src.live.guides.three: saturation

Repeated blind reviews of the area `site.src.live.guides.three` (6 files, 984 lines) at the frozen commit
`96a19e5b5c`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (19.3%). The next defect should cost about $0.14. `skulkr scour report site.src.live.guides.three` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.31 |    $0.03 |     2.9 |
|   2 | codex  |        9 |   5 |       16 |  12 |   4 |       25.0 |    9.0 |    36.0% | $0.32 |    $0.04 |     2.8 |
|   3 | codex  |       11 |   2 |       18 |   8 |   6 |       21.6 |    3.6 |    14.3% | $0.34 |    $0.05 |     3.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       33 |       44.7 |   11.7 |    19.3% |       – |
| all sources | Chao2     |         6 |       33 |        3.0 |   11.7 |    19.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                       | where                                                         | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------|---------------------------------------------------------------|------:|------:|----------|
| D1  | Scrubbing before Data loaded leaves the action disabled on the earlier timeline              | site/src/live/guides/in-order.ts:132 (onLoad)                 |     – |     0 | medium   |
| D2  | The in-order scrubber moves while paused but the report stays on the old frame               | site/src/live/guides/in-order.ts:138 (onInput)                |     1 |     2 | medium   |
| D3  | The in-order demo creates a separate frame-time origin                                       | site/src/live/guides/in-order.ts:157 (demo frame callback)    |     – |     0 | low      |
| D4  | The simulated hidden interval can end with the demo still reporting hidden                   | site/src/live/guides/frame-loop.ts:109 (hide click handler)   |     – |     0 | low      |
| D5  | Window blur stops the frame-loop demo without settling its trip                              | site/src/live/guides/frame-loop.ts:142 (blur)                 |     – |     0 | medium   |
| D6  | A seek into an older React card lift reports resting                                         | site/src/live/guides/react-stage.tsx:118 (Card)               |     – |     0 | medium   |
| D7  | An animated Three mesh can retain its hover glow after moving away from a stationary pointer | site/src/live/guides/three.ts:161 (point)                     |     – |     0 | medium   |
| D8  | Three resizes its drawing buffer every frame after the device pixel ratio changes            | site/src/live/guides/three.ts:258 (demo frame callback)       |     – |     0 | medium   |
| D9  | A failed WebGL initialization leaves the Three guide without a working demo or cleanup       | site/src/live/guides/three.ts:99 (demo setup)                 |     – |     0 | medium   |
| D10 | The frame ticker can start while the demo is already paused.                                 | site/src/live/guides/frame-loop.ts:68 (run)                   |     1 |     3 | medium   |
| D11 | The initial breathing fade can be skipped on a page that has been open.                      | site/src/live/guides/react-stage.tsx:163 (Breathe)            |     – |     0 | medium   |
| D12 | A new onFrame callback can leave a card stuck with its old lift label.                       | site/src/live/guides/react-stage.tsx:70 (StageProvider)       |     – |     0 | low      |
| D13 | The resize check can skip initial Three.js sizing.                                           | site/src/live/guides/three.ts:258 (demo frame callback)       |     – |     0 | medium   |
| D14 | Catch up advances the trip by hidden time even while the demo is paused.                     | site/src/live/guides/frame-loop.ts:112 (Hide timeout)         |     – |     0 | medium   |
| D15 | Re-entering a card during its hover fade makes it overshoot the hovered pose.                | site/src/live/guides/react-stage.tsx:128 (Card)               |     – |     0 | low      |
| D16 | The panel can raycast through pointer positions outside the canvas.                          | site/src/live/guides/three.ts:150 (under)                     |     – |     0 | low      |
| D17 | Seeking across Stop breathing leaves the toggle out of sync with the effect.                 | site/src/live/guides/react-stage.tsx:170 (BreatheSwitch)      |     1 |     3 | medium   |
| D18 | Animated instances can move outside the bounds Three.js uses for picking.                    | site/src/live/guides/three.ts:255 (demo frame callback)       |     – |     0 | low      |
| D19 | Starting playback on a stage that opened paused skips the opening trip.                      | site/src/live/guides/frame-loop.ts:194 (run)                  |     1 |     3 | medium   |
| D20 | The scrubber offers times outside the history the mix still retains.                         | site/src/live/guides/in-order.ts:180 (demo frame)             |     1 |     1 | medium   |
| D21 | Restarting breathing before its fade ends leaves two breathing voices active.                | site/src/live/guides/react-stage.tsx:184 (Breathe)            |     1 |     1 | low      |
| D22 | Tracking cleanup leaves the card's transform applied to the element.                         | site/src/live/guides/react-stage.tsx:83 (StageProvider)       |     1 |     3 | low      |
| D23 | A Three panel seek can leave glows from the previous state lit.                              | site/src/live/guides/three.ts:164 (hover)                     |     1 |     2 | medium   |
| D24 | A glow can return after the pointer leaves during blur settling.                             | site/src/live/guides/three.ts:167 (hover)                     |     1 |     1 | medium   |
| D25 | Resizing the page while the stage is paused stretches the Three canvas.                      | site/src/live/guides/three.ts:265 (demo frame)                |     1 |     1 | low      |
| D26 | Seeking through the panel while paused leaves the previous pose on screen.                   | site/src/live/guides/react-stage.tsx:62 (StageProvider)       |     1 |     2 | medium   |
| D27 | The scrubber cannot seek exactly to the latest displayed time                                | site/src/live/guides/in-order.ts:94 (demo setup)              |     2 |     1 | low      |
| D28 | A zero-width canvas installs a degenerate camera projection                                  | site/src/live/guides/three-fit.ts:19 (createFit)              |     2 |     2 | low      |
| D29 | Moving meshes can fork the recorded run immediately after a seek                             | site/src/live/guides/three.ts:268 (draw frame)                |     2 |     2 | medium   |
| D30 | The first Three frame starts at an arbitrary point in the motion                             | site/src/live/guides/three.ts:137 (demo setup)                |     2 |     2 | medium   |
| D31 | Stopping one Three scene clears another scene's picking hooks                                | site/src/live/guides/three.ts:229 (demo teardown)             |     2 |     1 | low      |
| D32 | An interrupted slider gesture can leave the sequence permanently held.                       | site/src/live/guides/in-order.ts:170 (onRelease registration) |     3 |     1 | medium   |
| D33 | Restarting the Three demo leaves old WebGL contexts alive until browser collection.          | site/src/live/guides/three.ts:128 (renderer cleanup)          |     3 |     1 | low      |
