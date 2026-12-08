# core.time.origin: saturation

Repeated blind reviews of the area `core.time.origin` (3 files, 612 lines) at the frozen commit
`3e9260fb70`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.32, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.30. `skulkr scour report core.time.origin` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   3 |        3 |   3 |   0 |          – |      – |        – | $0.40 |    $0.13 |     2.5 |
|   2 | codex  |        4 |   4 |        7 |   7 |   0 |       17.5 |   10.5 |    75.0% | $0.44 |    $0.12 |     2.7 |
|   3 | codex  |        4 |   1 |        8 |   5 |   3 |       10.8 |    2.8 |    28.4% | $0.38 |    $0.15 |     2.7 |
|   4 | codex  |        4 |   2 |       10 |   6 |   3 |       14.5 |    4.5 |    30.0% | $0.29 |    $0.15 |     1.6 |
|   5 | codex  |        4 |   3 |       13 |   9 |   2 |       29.2 |   16.2 |    42.6% | $0.52 |    $0.16 |     2.4 |
|   6 | codex  |        6 |   2 |       15 |   9 |   4 |       23.4 |    8.4 |    30.6% | $0.44 |    $0.16 |     2.6 |
|   7 | codex  |        5 |   1 |       16 |   7 |   6 |       19.5 |    3.5 |    18.1% | $0.44 |    $0.18 |     2.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        10 |       25 |       34.5 |    9.5 |    24.9% |       – |
| all sources | Chao2     |        10 |       25 |        7.0 |    9.5 |    24.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                      | where                                        | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------|----------------------------------------------|------:|------:|----------|
| D1  | Frozen state can step past a voice's end after a pause and keep-state seek                                  | src/engine/time/origin.ts:78 (keptEnd)       |     – |     0 | medium   |
| D2  | An owner cued backward dates later child origins to its own start                                           | src/engine/time/origin.ts:139 (originOf)     |     – |     0 | medium   |
| D3  | Reverse crossing history drops the backward leg of a ramp that turns forward                                | src/engine/time/origin.ts:55 (pastRunBack)   |     – |     0 | medium   |
| D4  | Dropping an intermediate clock loses the freeze cutoff after a keep-state seek                              | src/engine/time/origin.ts:30 (leave)         |     – |     0 | medium   |
| D5  | Resuming an owner can advance the fade of a child cued while the owner was paused.                          | src/engine/time/origin.ts:172 (startedAt)    |     – |     0 | medium   |
| D6  | A seek can leave a stale backward crossing visible to a frozen subject.                                     | src/engine/time/origin.ts:31 (leave)         |     – |     0 | low      |
| D7  | A reversed owner maps an unreachable child time to negative infinity                                        | src/engine/time/owner.ts:65 (mixTime)        |     – |     0 | medium   |
| D8  | A long-lived owner keeps every increasing child completion time                                             | src/engine/time/owner.ts:45 (Holding.left)   |     – |     0 | medium   |
| D9  | Nested clocks can map an unreachable start to a finite mark.                                                | src/engine/time/owner.ts:66 (mixTime)        |     – |     0 | medium   |
| D10 | An owner cued partway through maps a child's start mark to a time before the owner exists.                  | src/engine/time/owner.ts:65 (mixTime)        |     – |     0 | medium   |
| D11 | An owned subject freezes at the wrong time after its owner's reverse speed changes                          | src/engine/time/origin.ts:208 (ownedRunBack) |     1 |     1 | medium   |
| D12 | A scheduled child exit is dated at the wrong edge of a remap plateau on reversal                            | src/engine/time/owner.ts:74 (mixTime)        |     3 |     3 | medium   |
| D13 | Heading reports motion while an owner remap holds the child clock still                                     | src/engine/time/owner.ts:231 (heading)       |     – |     0 | medium   |
| D14 | Rewinding an owned child past a ramp's turn also undoes the earlier ramp command                            | src/engine/time/span-clock.ts:19 (unfit)     |     – |     0 | medium   |
| D15 | A new rate written at a restored anchor leaves a superseded later rate queued                               | src/engine/time/span-clock.ts:25 (unfit)     |     – |     0 | medium   |
| D16 | A child freezing after its second pass through the end misses its final state step.                         | src/engine/time/origin.ts:156 (origin)       |     6 |     1 | medium   |
| D17 | A keep-state owner seek past a child's end drops the unprobed time before the seek.                         | src/engine/time/origin.ts:85 (keptEnd)       |     – |     0 | medium   |
| D18 | Pausing an owner after a backward crossing hides the crossing from its frozen child.                        | src/engine/time/origin.ts:214 (ownedRunBack) |     – |     0 | medium   |
| D19 | Frequent owner rate writes can move an already established fade origin.                                     | src/engine/time/origin.ts:47 (leave)         |     – |     0 | medium   |
| D20 | A leaf remap masks the real direction of a voice that turns, so heading reports the wrong direction         | src/engine/time/owner.ts:236 (heading)       |     1 |     1 | medium   |
| D21 | A backdated child fade refits its span against the wrong clock                                              | src/engine/time/span-clock.ts:91 (readingAt) |     1 |     2 | medium   |
| D22 | A keep-state seek that lands exactly on the frozen end makes the patch step again                           | src/engine/time/origin.ts:96 (keptLocalEnd)  |     2 |     2 | medium   |
| D23 | A frozen child can step to the first reverse crossing instead of the last                                   | src/engine/time/origin.ts:271 (ownedRunBack) |     2 |     4 | medium   |
| D24 | Rewinding an owned rate write hides the clock that crossed a child's stagger                                | src/engine/time/origin.ts:247 (clockAt)      |     2 |     4 | medium   |
| D25 | An owner ramp can hide a child mark that is reachable at the edge of a remap plateau                        | src/engine/time/owner.ts:77 (mixTime)        |     2 |     2 | medium   |
| D26 | A voice misses the backward crossing when a ramp turns from forward to reverse                              | src/engine/time/origin.ts:74 (ranBackOn)     |     4 |     2 | medium   |
| D27 | Owned end detection misses the forward recrossing of the end during a reversing ramp                        | src/engine/time/origin.ts:218 (crossing)     |     4 |     2 | medium   |
| D28 | Freezing a child at its end ignores the backward edge of the owner's remap plateau                          | src/engine/time/origin.ts:228 (crossing)     |     5 |     2 | medium   |
| D29 | An anchor to a past mix mark shifts when its owner changes rate                                             | src/engine/time/origin.ts:237 (ownerReading) |     5 |     1 | medium   |
| D30 | A nested owner's fade origin changes depending on whether it was probed before clock compaction             | src/engine/time/origin.ts:314 (startedAt)    |     5 |     1 | medium   |
| D31 | A kept child seek can freeze state at an earlier visit to the same owner time instead of the current one    | src/engine/time/origin.ts:91 (keptEnd)       |     6 |     1 | medium   |
| D32 | An owned subject whose owner pauses at its start edge freezes at the start of that pause instead of its end | src/engine/time/origin.ts:284 (ownedRunBack) |     7 |     1 | medium   |
