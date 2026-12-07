# site.src.live.guides.react-stage: saturation

Repeated blind reviews of the area `site.src.live.guides.react-stage` (6 files, 990 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (18.0%). The next defect should cost about $0.09. `skulkr scour report site.src.live.guides.react-stage` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.18 |    $0.02 |     1.3 |
|   2 | codex  |       15 |   5 |       16 |   7 |   9 |       17.4 |    1.4 |     7.8% | $0.27 |    $0.03 |     2.4 |
|   3 | codex  |       16 |   7 |       23 |  11 |   5 |       31.1 |    8.1 |    18.0% | $0.32 |    $0.03 |     2.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       23 |       31.1 |    8.1 |    18.0% |       – |
| all sources | Chao2     |         3 |       23 |        3.0 |    8.1 |    18.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                       | where                                                       | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------|-------------------------------------------------------------|------:|------:|----------|
| D1  | Scrubbing before Data loaded leaves the action disabled on the earlier timeline              | site/src/live/guides/in-order.ts:132 (onLoad)               |     1 |     3 | medium   |
| D2  | Resizing the physics canvas leaves the simulated wall and tidy row at the old width          | site/src/live/guides/physics.ts:43 (demo setup)             |     1 |     3 | medium   |
| D3  | The in-order scrubber moves while paused but the report stays on the old frame               | site/src/live/guides/in-order.ts:138 (onInput)              |     1 |     1 | medium   |
| D4  | The in-order demo creates a separate frame-time origin                                       | site/src/live/guides/in-order.ts:157 (demo frame callback)  |     1 |     3 | low      |
| D5  | The simulated hidden interval can end with the demo still reporting hidden                   | site/src/live/guides/frame-loop.ts:109 (hide click handler) |     1 |     2 | low      |
| D6  | Window blur stops the frame-loop demo without settling its trip                              | site/src/live/guides/frame-loop.ts:142 (blur)               |     1 |     2 | medium   |
| D7  | Tidy places neighboring physics boxes on top of each other in narrow stages                  | site/src/live/guides/physics.ts:76 (tidy cue setup)         |     1 |     3 | medium   |
| D8  | A seek into an older React card lift reports resting                                         | site/src/live/guides/react-stage.tsx:118 (Card)             |     1 |     3 | medium   |
| D9  | An animated Three mesh can retain its hover glow after moving away from a stationary pointer | site/src/live/guides/three.ts:161 (point)                   |     1 |     3 | medium   |
| D10 | Three resizes its drawing buffer every frame after the device pixel ratio changes            | site/src/live/guides/three.ts:258 (demo frame callback)     |     1 |     3 | medium   |
| D11 | A failed WebGL initialization leaves the Three guide without a working demo or cleanup       | site/src/live/guides/three.ts:99 (demo setup)               |     1 |     2 | medium   |
| D12 | The frame ticker can start while the demo is already paused.                                 | site/src/live/guides/frame-loop.ts:68 (run)                 |     2 |     2 | medium   |
| D13 | The physics controls accept clicks before the simulation can act.                            | site/src/live/guides/physics.ts:41 (demo setup)             |     2 |     1 | medium   |
| D14 | The initial breathing fade can be skipped on a page that has been open.                      | site/src/live/guides/react-stage.tsx:163 (Breathe)          |     2 |     1 | medium   |
| D15 | A new onFrame callback can leave a card stuck with its old lift label.                       | site/src/live/guides/react-stage.tsx:70 (StageProvider)     |     2 |     1 | low      |
| D16 | Physics history omits the input that controls the tidy crossfade.                            | site/src/live/guides/physics.ts:51 (demo setup)             |     2 |     2 | medium   |
| D17 | The resize check can skip initial Three.js sizing.                                           | site/src/live/guides/three.ts:258 (demo frame callback)     |     3 |     1 | medium   |
| D18 | Tidy positions colliders partly inside the floor.                                            | site/src/live/guides/physics.ts:76 (demo setup)             |     3 |     1 | medium   |
| D19 | Catch up advances the trip by hidden time even while the demo is paused.                     | site/src/live/guides/frame-loop.ts:112 (Hide timeout)       |     3 |     1 | medium   |
| D20 | Re-entering a card during its hover fade makes it overshoot the hovered pose.                | site/src/live/guides/react-stage.tsx:128 (Card)             |     3 |     1 | low      |
| D21 | The panel can raycast through pointer positions outside the canvas.                          | site/src/live/guides/three.ts:150 (under)                   |     3 |     1 | low      |
| D22 | Seeking across Stop breathing leaves the toggle out of sync with the effect.                 | site/src/live/guides/react-stage.tsx:170 (BreatheSwitch)    |     3 |     1 | medium   |
| D23 | Animated instances can move outside the bounds Three.js uses for picking.                    | site/src/live/guides/three.ts:255 (demo frame callback)     |     3 |     1 | low      |
