# core.fold.contribution: saturation

Repeated blind reviews of the area `core.fold.contribution` (3 files, 922 lines) at the frozen commit
`d35ab013ad`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.16. `skulkr scour report core.fold.contribution` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.38 |    $0.04 |     3.1 |
|   2 | codex  |        9 |   4 |       14 |   9 |   5 |       18.1 |    4.0 |    22.4% | $0.33 |    $0.05 |     2.8 |
|   3 | codex  |        9 |   3 |       17 |   9 |   5 |       22.4 |    5.4 |    20.7% | $0.33 |    $0.06 |     2.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       17 |       22.4 |    5.4 |    20.7% |       – |
| all sources | Chao2     |         3 |       17 |        3.0 |    5.4 |    20.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                 | where                                              | first | codex | severity |
|-----|----------------------------------------------------------------------------------------|----------------------------------------------------|------:|------:|----------|
| D1  | A bounded voice can wait forever for a subject to settle outside its bound             | src/engine/fold/contribution.ts:91 (contribution)  |     1 |     2 | medium   |
| D2  | Leaving a weight bound can move the entire role later in the fold                      | src/engine/fold/contribution.ts:91 (contribution)  |     1 |     3 | medium   |
| D3  | Two atRest calls can disagree in the same frame with a gap-dependent weight            | src/engine/fold/contribution.ts:658 (read)         |     1 |     2 | medium   |
| D4  | A remapped retarget starts at the wrong mix-time speed                                 | src/engine/fold/contribution.ts:570 (slopeFor)     |     1 |     3 | medium   |
| D5  | Seek catch-up skips updates made through setting.keep                                  | src/engine/fold/contribution.ts:323 (ahead)        |     1 |     1 | medium   |
| D6  | Fixed-step callbacks read the sampling frame's elapsed time and pass at every tick     | src/engine/fold/contribution.ts:393 (tick)         |     1 |     2 | medium   |
| D7  | A channel named __proto__ disappears from a blank pose                                 | src/engine/fold/blank.ts:24 (Pose)                 |     1 |     3 | low      |
| D8  | An owner's stateful weight keeps its future state after a mix seek back                | src/engine/fold/weigh.ts:156 (ownerBase)           |     1 |     2 | medium   |
| D9  | Motion history under an owner ignores rewinds inside the retained window               | src/engine/fold/weigh.ts:100 (leastSince)          |     1 |     2 | medium   |
| D10 | Pulling an unrelated channel can erase a retarget's measured speed                     | src/engine/fold/contribution.ts:568 (slopeFor)     |     1 |     1 | medium   |
| D11 | A probe before the first sync can corrupt the samples used by the next retarget.       | src/engine/fold/contribution.ts:502 (samplesOf)    |     2 |     1 | medium   |
| D12 | An owned patch skips its final catch-up step when its owner rewinds it past its start. | src/engine/fold/contribution.ts:162 (contribution) |     2 |     1 | medium   |
| D13 | atRest can fold a role member that already left at rest.                               | src/engine/fold/contribution.ts:652 (read)         |     2 |     1 | medium   |
| D14 | A nested probe can misattribute an outer patch's event.                                | src/engine/fold/contribution.ts:129 (contribution) |     2 |     1 | medium   |
| D15 | A full-turn change is treated as motion on scalar angle channels                       | src/engine/fold/contribution.ts:582 (slopeFor)     |     3 |     1 | low      |
| D16 | An extra delta field can crash a fade that waits for rest                              | src/engine/fold/contribution.ts:609 (isRest)       |     3 |     1 | medium   |
| D17 | Pausing an owner can advance a frozen child's state past its end                       | src/engine/fold/contribution.ts:273 (endFor)       |     3 |     1 | medium   |
