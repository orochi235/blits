# site.src.live.guides.physics: saturation

Repeated blind reviews of the area `site.src.live.guides.physics` (6 files, 959 lines) at the frozen commit
`8b5163cca3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.05. `skulkr scour report site.src.live.guides.physics` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.16 |    $0.02 |     1.4 |
|   2 | codex  |        8 |   3 |       10 |   5 |   5 |       11.3 |    1.3 |    11.1% | $0.20 |    $0.04 |     1.7 |
|   3 | codex  |        6 |   1 |       11 |   5 |   2 |       15.2 |    4.2 |    17.0% | $0.16 |    $0.05 |     1.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        14 |       11 |       16.8 |    5.8 |    22.4% |       – |
| all sources | Chao2     |        14 |       11 |        3.0 |    5.8 |    22.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                         | where                                                                                             | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Rewinding the physics demo can leave the Tidy label out of sync with the blend target.                                                         | site/src/live/guides/physics.ts:103 (Tidy click handler)                                          |     – |     0 | medium   |
| D2  | The stage controls cover most of the Tidy button’s click target.                                                                               | site/src/live/guides/physics.ts:32 (demo setup)                                                   |     – |     0 | medium   |
| D3  | Losing focus after a seek overwrites the physics demo’s recorded future.                                                                       | site/src/live/guides/physics.ts:133 (demo frame registration)                                     |     – |     0 | medium   |
| D4  | Repeated gusts can push boxes over the walls and out of the demo.                                                                              | site/src/live/guides/physics.ts:105 (canvas click handler)                                        |     – |     0 | medium   |
| D5  | Tidy rows omit a column when it fits exactly.                                                                                                  | site/src/live/guides/physics-spots.ts:17 (spotsFor)                                               |     – |     0 | low      |
| D6  | The temporary blur fade changes the Tidy button label.                                                                                         | site/src/live/guides/physics.ts:97 (tidy)                                                         |     – |     0 | low      |
| D7  | Keyboard users cannot trigger a gust.                                                                                                          | site/src/live/guides/physics.ts:105 (demo setup)                                                  |     – |     0 | medium   |
| D8  | Seeking from the panel while the stage is paused leaves the physics demo showing its previous pose.                                            | site/src/live/guides/physics.ts:110 (animation frame registration)                                |     – |     0 | medium   |
| D9  | Resizing the paused physics demo stretches the boxes.                                                                                          | site/src/live/guides/physics.ts:114 (animation frame)                                             |     – |     0 | low      |
| D10 | A gust accepted before the first frame can expire without pushing anything.                                                                    | site/src/live/guides/physics.ts:105 (canvas click handler)                                        |     – |     0 | low      |
| D11 | While the debug panel holds the mix, the report slider snaps back to the mix's position instead of staying where the user dragged it           | site/src/live/guides/in-order.ts:185 (onInput)                                                    |     – |     0 | medium   |
| D12 | Data loaded shrinks the scrub range even when the debug panel keeps the recording, so the scrubber hides recorded times it could still seek to | site/src/live/guides/in-order.ts:137 (onLoad)                                                     |     – |     0 | medium   |
| D13 | During playback, assistive technology gets only fragments of the report's text                                                                 | site/src/live/guides/in-order.ts:44 (typed)                                                       |     – |     0 | medium   |
| D14 | Resizing the physics canvas leaves the simulated wall and tidy row at the old width                                                            | site/src/live/guides/physics.ts:43 (demo setup)                                                   |     – |     0 | medium   |
| D15 | Tidy places neighboring physics boxes on top of each other in narrow stages                                                                    | site/src/live/guides/physics.ts:76 (tidy cue setup)                                               |     – |     0 | medium   |
| D16 | The physics controls accept clicks before the simulation can act.                                                                              | site/src/live/guides/physics.ts:41 (demo setup)                                                   |     – |     0 | medium   |
| D17 | Physics history omits the input that controls the tidy crossfade.                                                                              | site/src/live/guides/physics.ts:51 (demo setup)                                                   |     – |     0 | medium   |
| D18 | Tidy positions colliders partly inside the floor.                                                                                              | site/src/live/guides/physics.ts:76 (demo setup)                                                   |     – |     0 | medium   |
| D19 | Clicking Tidy twice during a transition can issue the same command twice.                                                                      | site/src/live/guides/physics.ts:91 (demo click handler)                                           |     – |     0 | medium   |
| D20 | Widening the canvas can move boxes above the visible stage.                                                                                    | site/src/live/guides/physics.ts:107 (demo frame callback)                                         |     – |     0 | medium   |
| D21 | Incomplete tidy rows are left-aligned in a full row's slots.                                                                                   | site/src/live/guides/physics-spots.ts:18 (spotsFor)                                               |     – |     0 | medium   |
| D22 | A refused canvas context leaves the physics demo blank without an error message.                                                               | site/src/live/guides/physics.ts:47 (Rapier setup)                                                 |     – |     0 | low      |
| D23 | The tidy layout starts an extra row even when another box fits across the current row.                                                         | site/src/live/guides/physics-spots.ts:17 (spotsFor)                                               |     – |     0 | low      |
| D24 | Rotated boxes overlap when they spawn on narrow screens.                                                                                       | site/src/live/guides/physics.ts:73 (demo setup)                                                   |     – |     0 | medium   |
| D25 | Patch library leaves its controls and stage behind after teardown                                                                              | site/src/live/guides/patch-library.ts:90 (demo setup)                                             |     1 |     3 | medium   |
| D26 | Patch-library layout notifications can erase a recorded future                                                                                 | site/src/live/guides/patch-library.ts:110 (measure)                                               |     1 |     2 | medium   |
| D27 | Patch-library mix created by the clash button has no history                                                                                   | site/src/live/guides/patch-library.ts:181 (clash button handler)                                  |     1 |     1 | low      |
| D28 | Physics paint and frame sync both write the tidy animation's input                                                                             | site/src/live/guides/physics.ts:136 (paint), site/src/live/guides/physics.ts:162 (frame callback) |     1 |     3 | medium   |
| D29 | Physics skips the demo's focus-loss settle                                                                                                     | site/src/live/guides/physics.ts:167 (demo setup)                                                  |     1 |     3 | low      |
| D30 | Status text disagrees with the light during a replay                                                                                           | site/src/live/guides/status-lights.ts:142 (query-cache subscriber)                                |     1 |     3 | medium   |
| D31 | Removing the demo can overwrite another consumer's online setting                                                                              | site/src/live/guides/status-lights.ts:167 (demo cleanup)                                          |     1 |     2 | low      |
| D32 | The patch checker displays results for a flicker that has not been cued yet.                                                                   | site/src/live/guides/patch-library.ts:198 (paint)                                                 |     2 |     1 | low      |
| D33 | Hover highlights stay at their old location when the page scrolls.                                                                             | site/src/live/guides/patch-library.ts:125 (measure registration)                                  |     2 |     1 | low      |
| D34 | The type-in exposes report text to screen readers before it is visually revealed.                                                              | site/src/live/guides/in-order.ts:46 (typed)                                                       |     2 |     1 | low      |
| D35 | Data loaded appears actionable even when the panel prevents it from doing anything.                                                            | site/src/live/guides/in-order.ts:142 (onLoad)                                                     |     3 |     1 | low      |
