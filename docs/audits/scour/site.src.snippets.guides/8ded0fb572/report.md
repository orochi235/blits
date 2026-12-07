# site.src.snippets.guides: saturation

Repeated blind reviews of the area `site.src.snippets.guides` (8 files, 344 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (11.0%). The next defect should cost about $0.08. `skulkr scour report site.src.snippets.guides` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       20 |  20 |       20 |  20 |   0 |          – |      – |        – | $0.21 |    $0.01 |     2.1 |
|   2 | codex  |       22 |   9 |       29 |  10 |  19 |       30.3 |    1.3 |     4.3% | $0.23 |    $0.02 |     2.4 |
|   3 | codex  |       22 |   2 |       31 |  10 |   3 |       42.1 |   11.1 |    11.0% | $0.20 |    $0.02 |     2.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       31 |       42.1 |   11.1 |    11.0% |       – |
| all sources | Chao2     |         3 |       31 |        3.0 |   11.1 |    11.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                           | where                                                                             | first | codex | severity |
|-----|----------------------------------------------------------------------------------|-----------------------------------------------------------------------------------|------:|------:|----------|
| D1  | The registry example passes a single mix's subject to every mix's labeler        | site/src/snippets/guides/debugging/inspect.ts:23 (registry loop)                  |     1 |     3 | medium   |
| D2  | The hand-written frame loop omits the history required for panel scrubbing       | site/src/snippets/guides/frame-loop/by-hand.ts:9 (mix setup)                      |     1 |     3 | medium   |
| D3  | The ticker example omits the history required for panel scrubbing                | site/src/snippets/guides/frame-loop/ticker.ts:13 (mix setup)                      |     1 |     3 | medium   |
| D4  | The ticker example leaves its visibility listener and mix alive after teardown   | site/src/snippets/guides/frame-loop/ticker.ts:26 (visibilitychange registration)  |     1 |     3 | medium   |
| D5  | An HTTP error still starts the data-loaded shine                                 | site/src/snippets/guides/in-order/sequence.ts:35 (data fetch continuation)        |     1 |     3 | medium   |
| D6  | The hand-written loop has no way to stop drawing when its host unmounts          | site/src/snippets/guides/frame-loop/by-hand.ts:20 (wake registration)             |     1 |     2 | medium   |
| D7  | The sequence awaits completion without driving its mix                           | site/src/snippets/guides/in-order/sequence.ts:38 (completion awaits)              |     1 |     3 | medium   |
| D8  | Completed lines and underline disappear as their voices finish                   | site/src/snippets/guides/in-order/sequence.ts:31 (line cues)                      |     1 |     2 | medium   |
| D9  | The ordered-effects mix cannot be scrubbed as shown                              | site/src/snippets/guides/in-order/sequence.ts:13 (mix setup)                      |     1 |     3 | medium   |
| D10 | The React stage omits the history required for panel scrubbing                   | site/src/snippets/guides/react/stage.tsx:40 (StageProvider)                       |     1 |     3 | medium   |
| D11 | Untracking a React element leaves its last animated transform applied            | site/src/snippets/guides/react/stage.tsx:66 (track cleanup)                       |     1 |     3 | medium   |
| D12 | The instancing example stops animating newly enabled instances                   | site/src/snippets/guides/three/instanced.ts:25 (instance index setup)             |     1 |     3 | medium   |
| D13 | Animated instance matrices can leave three.js culling bounds stale               | site/src/snippets/guides/three/instanced.ts:50 (frame)                            |     1 |     3 | medium   |
| D14 | Hover tint writes fight when meshes share a material                             | site/src/snippets/guides/three/meshes.ts:67 (frame)                               |     1 |     3 | medium   |
| D15 | The mesh example keeps its render loop after scene teardown                      | site/src/snippets/guides/three/meshes.ts:70 (frame)                               |     1 |     3 | medium   |
| D16 | The instancing example keeps writing the field after scene teardown              | site/src/snippets/guides/three/instanced.ts:51 (frame)                            |     1 |     3 | medium   |
| D17 | The mesh example omits the history required for panel scrubbing                  | site/src/snippets/guides/three/meshes.ts:51 (mix setup)                           |     1 |     3 | medium   |
| D18 | The instancing example omits the history required for panel scrubbing            | site/src/snippets/guides/three/instanced.ts:27 (mix setup)                        |     1 |     3 | medium   |
| D19 | The displayed hand-written loop uses a mix it never defines                      | site/src/snippets/guides/frame-loop/by-hand.ts:11 (listing cut marker)            |     1 |     3 | medium   |
| D20 | The mesh listing calls the three.js renderer without its scene and camera        | site/src/snippets/guides/three/meshes.ts:69 (frame)                               |     1 |     3 | medium   |
| D21 | The debugging listing omits the import needed to enumerate watched mixes.        | site/src/snippets/guides/debugging/inspect.ts:22 (watched entries loop)           |     2 |     1 | low      |
| D22 | A draw exception permanently stops the hand-written frame loop.                  | site/src/snippets/guides/frame-loop/by-hand.ts:16 (tick)                          |     2 |     1 | medium   |
| D23 | The hand-written loop uses a valid animation frame ID as its sleep sentinel.     | site/src/snippets/guides/frame-loop/by-hand.ts:12 (tick and onWake)               |     2 |     1 | low      |
| D24 | The ticker listing omits the imports and kit setup needed by the displayed code. | site/src/snippets/guides/frame-loop/ticker.ts:13 (ticker setup)                   |     2 |     1 | low      |
| D25 | The sequence listing uses a mix without showing its setup.                       | site/src/snippets/guides/in-order/sequence.ts:19 (title cue)                      |     2 |     2 | medium   |
| D26 | The React provider publishes its mix before initializing its clock.              | site/src/snippets/guides/react/stage.tsx:41 (StageProvider effect)                |     2 |     1 | medium   |
| D27 | The Three.js listings omit the Blits imports their displayed frames depend on.   | site/src/snippets/guides/three/instanced.ts:19 (DOT construction)                 |     2 |     1 | low      |
| D28 | Three.js loop cues can skip their initial stagger on first display.              | site/src/snippets/guides/three/instanced.ts:28 (wave cue)                         |     2 |     1 | low      |
| D29 | The React and Three.js examples bypass focus settling.                           | site/src/snippets/guides/react/stage.tsx:43 (StageProvider frame scheduling)      |     2 |     1 | low      |
| D30 | The debugger's example mix omits the seek history required for scrubbing.        | site/src/snippets/guides/debugging/inspect.ts:14 (top-level mix construction)     |     3 |     1 | low      |
| D31 | The Three.js mesh row and instanced field run on separate clocks.                | site/src/snippets/guides/three/instanced.ts:27 (top-level field mix construction) |     3 |     1 | medium   |
