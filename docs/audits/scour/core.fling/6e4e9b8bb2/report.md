# core.fling: saturation

Repeated blind reviews of the area `core.fling` (2 files, 313 lines) at the frozen commit
`6e4e9b8bb2`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.06. `skulkr scour report core.fling` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.10 |    $0.02 |     1.1 |
|   2 | codex  |        7 |   4 |        9 |   6 |   3 |       12.0 |    3.0 |    25.0% | $0.11 |    $0.02 |     1.4 |
|   3 | codex  |        8 |   4 |       13 |   9 |   1 |       25.0 |   12.0 |    40.5% | $0.17 |    $0.03 |     1.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       24 |       40.3 |   16.3 |    29.2% |       – |
| all sources | Chao2     |         6 |       24 |        3.0 |   16.3 |    29.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                      | where                                            | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------|--------------------------------------------------|------:|------:|----------|
| D1  | A new vector track returns a scalar before its first sample                                                 | src/fling.ts:78 (track.velocity)                 |     1 |     3 | medium   |
| D2  | Nested fling targets can leave the inner drag stuck.                                                        | src/fling.ts:132 (down)                          |     1 |     1 | medium   |
| D3  | Pointer stand-ins retain capture after release or cancellation.                                             | src/fling.ts:183 (up), src/fling.ts:190 (cancel) |     1 |     3 | medium   |
| D4  | A failed press can leave pointer moves using uninitialized drag state.                                      | src/fling.ts:142 (down)                          |     1 |     3 | low      |
| D5  | Computed velocities are typed as the input sample literals even when their values differ.                   | src/fling/track.ts:90 (track.velocity)           |     1 |     1 | low      |
| D6  | A subject caught beyond drag reach requires thousands of extra pixels of inward drag to return to the edge. | src/fling.ts:156 (place)                         |     2 |     1 | medium   |
| D7  | Dragging outward can move a subject caught beyond drag reach.                                               | src/fling.ts:163 (place)                         |     2 |     2 | low      |
| D8  | A nonfinite scale can write NaN on a click without movement.                                                | src/fling.ts:87 (fling)                          |     2 |     1 | low      |
| D9  | High-resolution epoch timestamps can halve the measured velocity slope.                                     | src/fling/track.ts:74 (velocity)                 |     2 |     1 | low      |
| D10 | Releasing outside a target without pointer capture leaves the drag stuck.                                   | src/fling.ts:141 (down)                          |     3 |     1 | medium   |
| D11 | Pressing a spring fails to stop its motion.                                                                 | src/fling.ts:150 (down)                          |     3 |     1 | medium   |
| D12 | A NaN timestamp prevents the tracker from evicting samples.                                                 | src/fling/track.ts:47 (add)                      |     3 |     1 | low      |
| D13 | An active drag keeps using stale bounds after a resize.                                                     | src/fling.ts:143 (down)                          |     3 |     1 | medium   |
| D14 | A change in sample width makes the velocity NaN                                                             | src/fling.ts:70 (track.velocity)                 |     – |     0 | low      |
| D15 | Identical timestamps can grow the sample buffer indefinitely                                                | src/fling.ts:51 (track.add)                      |     – |     0 | low      |
| D16 | A vector glide gets scalar commands with the default axis                                                   | src/fling.ts:175 (fling)                         |     – |     0 | medium   |
| D17 | Release movement at a hard edge can be mistaken for stillness                                               | src/fling.ts:211 (fling.up)                      |     – |     0 | medium   |
| D18 | Teardown during an overscrolled drag leaves the subject held outside its bounds                             | src/fling.ts:229 (fling teardown)                |     – |     0 | medium   |
| D19 | An infinite give corrupts the held position after crossing an edge                                          | src/fling.ts:106 (resist)                        |     – |     0 | low      |
| D20 | Grabbing a glide far outside its bounds can snap it on release                                              | src/fling.ts:111 (unresist)                      |     – |     0 | medium   |
| D21 | Motion on the unused pointer axis can restart a stale fling                                                 | src/fling.ts:204 (fling.move)                    |     – |     0 | medium   |
| D22 | Disposing an active fling leaves pointer capture on the target.                                             | src/fling.ts:229 (fling disposer)                |     – |     0 | medium   |
| D23 | An infinite tracking window retains every pointer sample.                                                   | src/fling.ts:36 (track)                          |     – |     0 | low      |
| D24 | A rejected pointer capture locks fling to the failed pointer.                                               | src/fling.ts:183 (fling.down)                    |     – |     0 | medium   |
