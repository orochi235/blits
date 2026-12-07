# site.src.live.guides.physics: saturation

Repeated blind reviews of the area `site.src.live.guides.physics` (6 files, 752 lines) at the frozen commit
`96a19e5b5c`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (6.5%). The next defect should cost about $0.29. `skulkr scour report site.src.live.guides.physics` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       12 |  13 |       13 |  13 |   0 |          – |      – |        – | $0.23 |    $0.02 |     2.1 |
|   2 | codex  |       12 |   3 |       16 |   7 |   9 |       17.4 |    1.4 |     7.8% | $0.31 |    $0.03 |     4.6 |
|   3 | codex  |       12 |   4 |       20 |   9 |   5 |       25.4 |    5.4 |    15.6% | $0.23 |    $0.04 |     3.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       20 |       22.6 |    2.6 |     6.5% |       – |
| all sources | Chao2     |         6 |       20 |        3.0 |    2.6 |     6.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                 | where                                                           | first | codex | severity |
|-----|----------------------------------------------------------------------------------------|-----------------------------------------------------------------|------:|------:|----------|
| D1  | Changing a flicker fault rewrites the behavior of previously cued voices               | site/src/live/guides/patch-library.ts:132 (recue)               |     1 |     3 | medium   |
| D2  | The panel button can keep offering to open an already mounted panel                    | site/src/live/guides/debugging.ts:141 (demo setup)              |     1 |     2 | low      |
| D3  | Resizing the lamp stage can leave the wrong lamp glowing                               | site/src/live/guides/patch-library.ts:119 (pointermove handler) |     3 |     1 | low      |
| D4  | Scrubbing back exposes expired history on the next drag                                | site/src/live/guides/scrubbing.ts:88 (frame callback)           |     1 |     2 | high     |
| D5  | The status demo restores an outdated global online state                               | site/src/live/guides/status-lights.ts:124 (demo cleanup)        |     1 |     2 | medium   |
| D6  | The Offline button can disagree with whether queries can start                         | site/src/live/guides/status-lights.ts:43 (demo setup)           |     3 |     1 | medium   |
| D7  | Seeking the status lights rewinds the animation without rewinding the query state      | site/src/live/guides/status-lights.ts:51 (demo setup)           |     1 |     3 | medium   |
| D8  | Server replies are delivered by the status-light animation frame callback.             | site/src/live/guides/status-lights.ts:132 (demo frame callback) |     1 |     1 | medium   |
| D9  | Scrubbing the glow lamps loses the recorded pointer interaction                        | site/src/live/guides/patch-library.ts:98 (demo mix options)     |     1 |     1 | medium   |
| D10 | Resizing the physics canvas leaves the simulated wall and tidy row at the old width    | site/src/live/guides/physics.ts:43 (demo setup)                 |     – |     0 | medium   |
| D11 | Tidy places neighboring physics boxes on top of each other in narrow stages            | site/src/live/guides/physics.ts:76 (tidy cue setup)             |     – |     0 | medium   |
| D12 | The physics controls accept clicks before the simulation can act.                      | site/src/live/guides/physics.ts:41 (demo setup)                 |     – |     0 | medium   |
| D13 | Physics history omits the input that controls the tidy crossfade.                      | site/src/live/guides/physics.ts:51 (demo setup)                 |     – |     0 | medium   |
| D14 | Tidy positions colliders partly inside the floor.                                      | site/src/live/guides/physics.ts:76 (demo setup)                 |     – |     0 | medium   |
| D15 | Clicking Tidy twice during a transition can issue the same command twice.              | site/src/live/guides/physics.ts:91 (demo click handler)         |     1 |     3 | medium   |
| D16 | Widening the canvas can move boxes above the visible stage.                            | site/src/live/guides/physics.ts:107 (demo frame callback)       |     1 |     3 | medium   |
| D17 | The Offline switch changes connectivity for unrelated query clients.                   | site/src/live/guides/status-lights.ts:118 (demo)                |     1 |     2 | medium   |
| D18 | A panel seek can stop the frame loop while a reply is pending.                         | site/src/live/guides/status-lights.ts:130 (demo frame callback) |     1 |     1 | medium   |
| D19 | The scrubber offers times before the mix was created.                                  | site/src/live/guides/scrubbing.ts:88 (demo frame callback)      |     1 |     3 | high     |
| D20 | Incomplete tidy rows are left-aligned in a full row's slots.                           | site/src/live/guides/physics-spots.ts:18 (spotsFor)             |     1 |     3 | medium   |
| D21 | The fault checker advances the shared state before the live flicker starts.            | site/src/live/guides/patch-library.ts:133 (recue)               |     2 |     1 | low      |
| D22 | The debugging readout clips its weight column on narrow screens.                       | site/src/live/guides/debugging.ts:154 (demo frame)              |     2 |     1 | medium   |
| D23 | A refused canvas context leaves the physics demo blank without an error message.       | site/src/live/guides/physics.ts:47 (Rapier setup)               |     2 |     2 | low      |
| D24 | The tidy layout starts an extra row even when another box fits across the current row. | site/src/live/guides/physics-spots.ts:17 (spotsFor)             |     3 |     1 | low      |
| D25 | Rotated boxes overlap when they spawn on narrow screens.                               | site/src/live/guides/physics.ts:73 (demo setup)                 |     3 |     1 | medium   |
