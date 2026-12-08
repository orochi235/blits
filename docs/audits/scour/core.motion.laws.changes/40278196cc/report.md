# core.motion.laws.changes: saturation

Repeated blind reviews of the area `core.motion.laws.changes` (3 files, 610 lines) at the frozen commit
`40278196cc`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.27). The next defect should cost about $1.79. `skulkr scour report core.motion.laws.changes` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.20 |    $0.04 |     1.6 |
|   2 | codex  |        6 |   1 |        6 |   1 |   5 |        6.0 |    0.1 |     0.8% | $0.25 |    $0.08 |     2.0 |
|   3 | codex  |        3 |   0 |        6 |   1 |   2 |        6.2 |    0.2 |     2.4% | $0.21 |    $0.11 |     1.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        6 |        6.2 |    0.2 |     2.4% |       – |
| all sources | Chao2     |         3 |        6 |        3.0 |    0.2 |     2.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                          | where                                                 | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------|-------------------------------------------------------|------:|------:|----------|
| D1  | Rewind keeps a backdated change made after the rewind frame                                     | src/values/motion/laws/changes.ts:157 (cut)           |     – |     0 | medium   |
| D2  | A pending change before voice time zero is invisible to read                                    | src/values/motion/laws/changes.ts:94 (peek)           |     – |     0 | medium   |
| D3  | Projection uses mix time as the voice timestamp of an untimed change                            | src/values/motion/laws/changes.ts:87 (peek)           |     – |     0 | medium   |
| D4  | Projection can skip an explicit change that falls before a retimed sleeping change              | src/values/motion/laws/changes.ts:84 (peek)           |     – |     0 | medium   |
| D5  | An invalid motion change can revive a faded-out subject                                         | src/values/motion/laws/changes.ts:17 (change)         |     – |     0 | medium   |
| D6  | A failed stretch release leaves an empty queue marked pending                                   | src/values/motion/laws/changes.ts:254 (commit)        |     – |     0 | medium   |
| D7  | Nested easing evaluation can discard the outer retarget's landing position                      | src/values/motion/laws/changes.ts:208 (appliedLatest) |     – |     0 | low      |
| D8  | A NaN change time disagrees between probe and read and poisons the run                          | src/values/motion/laws/changes.ts:253 (commit)        |     – |     0 | low      |
| D9  | A tape change makes projection discard an untimed change already waiting for the subject        | src/values/motion/laws/changes.ts:109 (dueTo)         |     – |     0 | medium   |
| D10 | Reflecting glide releases can compute the destination and edges from different bounds.          | src/values/motion/laws/changes.ts:229 (released)      |     – |     0 | low      |
| D11 | Inserting a change late leaves later stretches based on the superseded motion.                  | src/values/motion/laws/changes.ts:290 (insert)        |     – |     0 | medium   |
| D12 | A failed backdated release leaves a partially rebuilt run                                       | src/values/motion/laws/changes.ts:325 (commit)        |     1 |     3 | medium   |
| D13 | A change before voice time zero is replaced by the original stretch at zero                     | src/values/motion/laws/changes.ts:355 (insert)        |     1 |     2 | medium   |
| D14 | A sleeping change and an explicit change at its wake run in opposite orders in preview and live | src/values/motion/laws/chain.ts:51 (dueBy)            |     1 |     3 | medium   |
| D15 | A first-read change compares the mix clock with the subject's voice clock                       | src/values/motion/laws/chain.ts:48 (dueBy)            |     1 |     2 | medium   |
| D16 | A release callback can cause commit to discard a different queued change                        | src/values/motion/laws/changes.ts:325 (commit)        |     1 |     3 | medium   |
| D17 | A backdated change can permanently alter a stretch that must survive a rewind.                  | src/values/motion/laws/changes.ts:358 (insert)        |     2 |     1 | medium   |
