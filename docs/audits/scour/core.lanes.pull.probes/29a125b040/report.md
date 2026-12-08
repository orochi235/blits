# core.lanes.pull.probes: saturation

Repeated blind reviews of the area `core.lanes.pull.probes` (5 files, 800 lines) at the frozen commit
`29a125b040`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (16.1%). The next defect should cost about $0.32. `skulkr scour report core.lanes.pull.probes` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        6 |   6 |        6 |   6 |   0 |          – |      – |        – | $0.35 |    $0.06 |     2.5 |
|   2 | codex  |        7 |   3 |        9 |   5 |   4 |       10.6 |    1.6 |    14.8% | $0.34 |    $0.08 |     2.7 |
|   3 | codex  |        6 |   0 |        9 |   3 |   2 |       10.5 |    1.5 |     9.5% | $0.37 |    $0.12 |     2.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       15 |       20.0 |    5.0 |    16.1% |       – |
| all sources | Chao2     |         6 |       15 |        3.0 |    5.0 |    16.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                              | where                                                                                                                                    | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Copyout writes two vector channels into the same array when their out values alias                  | src/engine/lanes/pull/copyout.ts:23 (filled)                                                                                             |     1 |     1 | medium   |
| D2  | Roles lerp an angle axis in a mixed-operation vector instead of taking its mean direction           | src/engine/lanes/pull/gather.ts:153 (gatherInto)                                                                                         |     – |     0 | medium   |
| D3  | A replacing color with a NaN first component disappears from a laned pose                           | src/engine/lanes/pull/copyout.ts:52 (copier), src/engine/lanes/pull/copyout.ts:67 (loop)                                                 |     2 |     1 | low      |
| D4  | Generated copyout silently skips writes to read-only output slots                                   | src/engine/lanes/pull/written.ts:18 (written)                                                                                            |     – |     0 | low      |
| D5  | Lane copyout returns a one-axis replacement vector as a number.                                     | src/engine/lanes/pull/gather.ts:398 (foldInto), src/engine/lanes/pull/copyout.ts:49 (copier), src/engine/lanes/pull/copyout.ts:69 (loop) |     – |     0 | medium   |
| D6  | Replacement color lanes pad short winning arrays with NaN.                                          | src/engine/lanes/pull/gather.ts:407 (foldInto), src/engine/lanes/pull/copyout.ts:18 (filled)                                             |     – |     0 | low      |
| D7  | A repeated angle write increases the role weight without contributing its vote to the angle mean.   | src/engine/lanes/pull/gather.ts:148 (gatherInto)                                                                                         |     – |     0 | low      |
| D8  | A role collapses a larger color stack into one layer before folding it                              | src/engine/lanes/pull/gather.ts:153 (gatherInto)                                                                                         |     – |     0 | low      |
| D9  | A laned __proto__ channel writes the output object's prototype.                                     | src/engine/lanes/pull/copyout.ts:45 (copier)                                                                                             |     1 |     3 | medium   |
| D10 | Whole-pose probe history drops present NaN values.                                                  | src/engine/lanes/pull/probes.ts:183 (noterFor)                                                                                           |     1 |     3 | medium   |
| D11 | Zero-width probe channels can overwrite the next subject's timestamp.                               | src/engine/lanes/pull/probes.ts:193 (noterFor)                                                                                           |     1 |     3 | low      |
| D12 | A bounded role leader loses its position in the lane fold.                                          | src/engine/lanes/pull/gather.ts:67 (gatherRole)                                                                                          |     1 |     3 | medium   |
| D13 | Probe history can keep object subjects alive through their sampled values.                          | src/engine/lanes/pull/probes.ts:193 (noterFor)                                                                                           |     1 |     1 | medium   |
| D14 | Recording a valid object-valued probe can throw when the value contains a callback property.        | src/engine/lanes/pull/probes.ts:193 (noterFor)                                                                                           |     2 |     2 | medium   |
| D15 | Probe history stores live Map references, so later mutations can change previously recorded values. | src/engine/lanes/pull/probes.ts:193 (noterFor)                                                                                           |     2 |     2 | medium   |
