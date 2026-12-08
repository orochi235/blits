# core.time.owner: saturation

Repeated blind reviews of the area `core.time.owner` (3 files, 562 lines) at the frozen commit
`6a6cc297ee`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.15. `skulkr scour report core.time.owner` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.24 |    $0.05 |     2.3 |
|   2 | codex  |        5 |   3 |        8 |   6 |   2 |       12.5 |    4.5 |    36.0% | $0.33 |    $0.07 |     3.3 |
|   3 | codex  |        6 |   4 |       12 |  10 |   0 |       42.0 |   30.0 |    56.3% | $0.30 |    $0.07 |     2.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       15 |       31.9 |   16.9 |    33.1% |       – |
| all sources | Chao2     |         6 |       15 |        3.0 |   16.9 |    33.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                     | where                                        | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------|----------------------------------------------|------:|------:|----------|
| D1  | Frozen state can step past a voice's end after a pause and keep-state seek                 | src/engine/time/origin.ts:78 (keptEnd)       |     – |     0 | medium   |
| D2  | An owner cued backward dates later child origins to its own start                          | src/engine/time/origin.ts:139 (originOf)     |     2 |     1 | medium   |
| D3  | Reverse crossing history drops the backward leg of a ramp that turns forward               | src/engine/time/origin.ts:55 (pastRunBack)   |     3 |     1 | medium   |
| D4  | Dropping an intermediate clock loses the freeze cutoff after a keep-state seek             | src/engine/time/origin.ts:30 (leave)         |     – |     0 | medium   |
| D5  | Resuming an owner can advance the fade of a child cued while the owner was paused.         | src/engine/time/origin.ts:172 (startedAt)    |     3 |     1 | medium   |
| D6  | A seek can leave a stale backward crossing visible to a frozen subject.                    | src/engine/time/origin.ts:31 (leave)         |     – |     0 | low      |
| D7  | A reversed owner maps an unreachable child time to negative infinity                       | src/engine/time/owner.ts:65 (mixTime)        |     – |     0 | medium   |
| D8  | A long-lived owner keeps every increasing child completion time                            | src/engine/time/owner.ts:45 (Holding.left)   |     – |     0 | medium   |
| D9  | Nested clocks can map an unreachable start to a finite mark.                               | src/engine/time/owner.ts:66 (mixTime)        |     – |     0 | medium   |
| D10 | An owner cued partway through maps a child's start mark to a time before the owner exists. | src/engine/time/owner.ts:65 (mixTime)        |     – |     0 | medium   |
| D11 | An owned subject freezes at the wrong time after its owner's reverse speed changes         | src/engine/time/origin.ts:208 (ownedRunBack) |     1 |     1 | medium   |
| D12 | A scheduled child exit is dated at the wrong edge of a remap plateau on reversal           | src/engine/time/owner.ts:74 (mixTime)        |     1 |     3 | medium   |
| D13 | Heading reports motion while an owner remap holds the child clock still                    | src/engine/time/owner.ts:231 (heading)       |     1 |     1 | medium   |
| D14 | Rewinding an owned child past a ramp's turn also undoes the earlier ramp command           | src/engine/time/span-clock.ts:19 (unfit)     |     1 |     3 | medium   |
| D15 | A new rate written at a restored anchor leaves a superseded later rate queued              | src/engine/time/span-clock.ts:25 (unfit)     |     1 |     1 | medium   |
| D16 | A child freezing after its second pass through the end misses its final state step.        | src/engine/time/origin.ts:156 (origin)       |     2 |     1 | medium   |
| D17 | A keep-state owner seek past a child's end drops the unprobed time before the seek.        | src/engine/time/origin.ts:85 (keptEnd)       |     2 |     1 | medium   |
| D18 | Pausing an owner after a backward crossing hides the crossing from its frozen child.       | src/engine/time/origin.ts:214 (ownedRunBack) |     3 |     1 | medium   |
| D19 | Frequent owner rate writes can move an already established fade origin.                    | src/engine/time/origin.ts:47 (leave)         |     3 |     1 | medium   |
