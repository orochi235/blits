# core.lanes.pull.probes: saturation

Repeated blind reviews of the area `core.lanes.pull.probes` (5 files, 924 lines) at the frozen commit
`f19819e02a`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Stopped: the next defect would cost about $0.39, over the limit of $0.37 (4× the $0.09 going rate). The next defect should cost about $0.39. `skulkr scour report core.lanes.pull.probes` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.54 |    $0.27 |     2.5 |
|   2 | codex  |        3 |   2 |        4 |   3 |   1 |        4.8 |    0.8 |    36.0% | $0.53 |    $0.27 |     3.0 |
|   3 | codex  |        3 |   1 |        5 |   3 |   1 |        6.0 |    1.0 |    28.1% | $0.52 |    $0.32 |     2.9 |
|   4 | codex  |        1 |   0 |        5 |   3 |   1 |        6.1 |    1.1 |    27.3% | $0.39 |    $0.40 |     2.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        10 |       11 |       23.6 |   12.6 |    45.8% |       – |
| all sources | Chao2     |        10 |       11 |        4.0 |   12.6 |    45.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                    | where                                                                                                                                    | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Copyout writes two vector channels into the same array when their out values alias                                        | src/engine/lanes/pull/copyout.ts:23 (filled)                                                                                             |     – |     0 | medium   |
| D2  | A replacing color with a NaN first component disappears from a laned pose                                                 | src/engine/lanes/pull/copyout.ts:52 (copier), src/engine/lanes/pull/copyout.ts:67 (loop)                                                 |     – |     0 | low      |
| D3  | Generated copyout silently skips writes to read-only output slots                                                         | src/engine/lanes/pull/written.ts:18 (written)                                                                                            |     – |     0 | low      |
| D4  | A laned __proto__ channel writes the output object's prototype.                                                           | src/engine/lanes/pull/copyout.ts:45 (copier)                                                                                             |     – |     0 | medium   |
| D5  | Laned ink copyout can throw when probing writes into a mutable output object                                              | src/engine/lanes/pull/copyout.ts:29 (filled)                                                                                             |     – |     0 | low      |
| D6  | The lane copier writes into an array the output pose inherits, so it overwrites the array that several output poses share | src/engine/lanes/pull/copyout.ts:51 (copier)                                                                                             |     – |     0 | low      |
| D7  | Laned copyout exposes an inherited value for a rest-less channel with no contribution.                                    | src/engine/lanes/pull/copyout.ts:58 (copier), src/engine/lanes/pull/copyout.ts:93 (loop)                                                 |     – |     0 | medium   |
| D8  | Lane copyout skips an array channel's custom rest copier                                                                  | src/engine/lanes/pull/copyout.ts:38 (filled)                                                                                             |     – |     0 | low      |
| D9  | Roles lerp an angle axis in a mixed-operation vector instead of taking its mean direction                                 | src/engine/lanes/pull/gather.ts:153 (gatherInto)                                                                                         |     – |     0 | medium   |
| D10 | Lane copyout returns a one-axis replacement vector as a number.                                                           | src/engine/lanes/pull/gather.ts:398 (foldInto), src/engine/lanes/pull/copyout.ts:49 (copier), src/engine/lanes/pull/copyout.ts:69 (loop) |     – |     0 | medium   |
| D11 | Replacement color lanes pad short winning arrays with NaN.                                                                | src/engine/lanes/pull/gather.ts:407 (foldInto), src/engine/lanes/pull/copyout.ts:18 (filled)                                             |     – |     0 | low      |
| D12 | A repeated angle write increases the role weight without contributing its vote to the angle mean.                         | src/engine/lanes/pull/gather.ts:148 (gatherInto)                                                                                         |     – |     0 | low      |
| D13 | A role collapses a larger color stack into one layer before folding it                                                    | src/engine/lanes/pull/gather.ts:153 (gatherInto)                                                                                         |     – |     0 | low      |
| D14 | A bounded role leader loses its position in the lane fold.                                                                | src/engine/lanes/pull/gather.ts:67 (gatherRole)                                                                                          |     – |     0 | medium   |
| D15 | A role fills a member's omitted heading axis with the value of the vector's first axis                                    | src/engine/lanes/pull/gather.ts:153 (gatherInto)                                                                                         |     – |     0 | medium   |
| D16 | Lanes truncate an ink pose when it is used as a replacement color                                                         | src/engine/lanes/pull/gather.ts:435 (foldInto)                                                                                           |     – |     0 | medium   |
| D17 | Lane roles ignore custom interpolators on stock numeric channels.                                                         | src/engine/lanes/pull/gather.ts:126 (gatherScalar), src/engine/lanes/pull/gather.ts:171 (gatherInto)                                     |     – |     0 | medium   |
| D18 | Whole-pose probe history drops present NaN values.                                                                        | src/engine/lanes/pull/probes.ts:183 (noterFor)                                                                                           |     – |     0 | medium   |
| D19 | Zero-width probe channels can overwrite the next subject's timestamp.                                                     | src/engine/lanes/pull/probes.ts:193 (noterFor)                                                                                           |     – |     0 | low      |
| D20 | Probe history can keep object subjects alive through their sampled values.                                                | src/engine/lanes/pull/probes.ts:193 (noterFor)                                                                                           |     – |     0 | medium   |
| D21 | Recording a valid object-valued probe can throw when the value contains a callback property.                              | src/engine/lanes/pull/probes.ts:193 (noterFor)                                                                                           |     – |     0 | medium   |
| D22 | Probe history stores live Map references, so later mutations can change previously recorded values.                       | src/engine/lanes/pull/probes.ts:193 (noterFor)                                                                                           |     – |     0 | medium   |
| D23 | Pull history drops a zero-width vector even when it is present                                                            | src/engine/lanes/pull/sample.ts:8 (valueAt)                                                                                              |     – |     0 | low      |
| D24 | A kept probe callback holds a reference to its subject, so the subject's probe row is never collected                     | src/engine/lanes/pull/probes.ts:194 (noterFor), src/engine/lanes/pull/probes.ts:225 (noteLoop)                                           |     – |     0 | medium   |
| D25 | Pull history reconstructs an absent zero-width channel as a present empty vector.                                         | src/engine/lanes/pull/sample.ts:8 (valueAt)                                                                                              |     – |     0 | low      |
| D26 | Generated probe recording throws for a multi-axis channel                                                                 | src/engine/lanes/pull/probes.ts:210 (noterFor)                                                                                           |     – |     0 | high     |
| D27 | Seeking invalidates probe samples while retaining their nonnumeric copies                                                 | src/engine/lanes/pull/probes.ts:141 (Probes.clear)                                                                                       |     – |     0 | medium   |
| D28 | A bounded role member anchors the role's position in the fold before that member's subject has started                    | src/engine/lanes/pull/gather.ts:69 (gatherRole)                                                                                          |     1 |     4 | medium   |
| D29 | Lanes clip a heading vector's ordered color between role members instead of carrying it unclipped through the role's fold | src/engine/lanes/pull/gather.ts:157 (gatherInto)                                                                                         |     1 |     2 | medium   |
| D30 | An ink role drops signed coverage when its only active member writes a four-component color                               | src/engine/lanes/pull/gather.ts:180 (gatherInto)                                                                                         |     2 |     1 | low      |
| D31 | Duplicate replacement writes share one band on lanes but use separate bands off lanes                                     | src/engine/lanes/pull/gather.ts:464 (gate)                                                                                               |     2 |     1 | low      |
| D32 | Lane copy-out calls a replacement channel's copy on an empty array                                                        | src/engine/lanes/pull/copyout.ts:38 (filled)                                                                                             |     3 |     1 | medium   |
