# core.fold.contribution: saturation

Repeated blind reviews of the area `core.fold.contribution` (3 files, 922 lines) at the frozen commit
`d35ab013ad`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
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
|   4 | codex  |       10 |   8 |       25 |  17 |   3 |       61.1 |   36.1 |    40.0% | $0.68 |    $0.07 |     4.4 |
|   5 | codex  |        7 |   1 |       26 |  14 |   7 |       37.2 |   11.2 |    24.9% | $0.43 |    $0.08 |     2.8 |
|   6 | codex  |       12 |   5 |       31 |  16 |   8 |       44.3 |   13.3 |    23.4% | $0.71 |    $0.09 |     5.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |         6 |       31 |        6.0 |   13.3 |    23.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                          | where                                              | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------|----------------------------------------------------|------:|------:|----------|
| D1  | A bounded voice can wait forever for a subject to settle outside its bound                      | src/engine/fold/contribution.ts:91 (contribution)  |     1 |     2 | medium   |
| D2  | Leaving a weight bound can move the entire role later in the fold                               | src/engine/fold/contribution.ts:91 (contribution)  |     1 |     5 | medium   |
| D3  | Two atRest calls can disagree in the same frame with a gap-dependent weight                     | src/engine/fold/contribution.ts:658 (read)         |     1 |     3 | medium   |
| D4  | A remapped retarget starts at the wrong mix-time speed                                          | src/engine/fold/contribution.ts:570 (slopeFor)     |     1 |     4 | medium   |
| D5  | Seek catch-up skips updates made through setting.keep                                           | src/engine/fold/contribution.ts:323 (ahead)        |     1 |     1 | medium   |
| D6  | Fixed-step callbacks read the sampling frame's elapsed time and pass at every tick              | src/engine/fold/contribution.ts:393 (tick)         |     1 |     4 | medium   |
| D7  | A channel named __proto__ disappears from a blank pose                                          | src/engine/fold/blank.ts:24 (Pose)                 |     1 |     3 | low      |
| D8  | An owner's stateful weight keeps its future state after a mix seek back                         | src/engine/fold/weigh.ts:156 (ownerBase)           |     1 |     2 | medium   |
| D9  | Motion history under an owner ignores rewinds inside the retained window                        | src/engine/fold/weigh.ts:100 (leastSince)          |     1 |     2 | medium   |
| D10 | Pulling an unrelated channel can erase a retarget's measured speed                              | src/engine/fold/contribution.ts:568 (slopeFor)     |     1 |     1 | medium   |
| D11 | A probe before the first sync can corrupt the samples used by the next retarget.                | src/engine/fold/contribution.ts:502 (samplesOf)    |     2 |     1 | medium   |
| D12 | An owned patch skips its final catch-up step when its owner rewinds it past its start.          | src/engine/fold/contribution.ts:162 (contribution) |     2 |     1 | medium   |
| D13 | atRest can fold a role member that already left at rest.                                        | src/engine/fold/contribution.ts:652 (read)         |     2 |     1 | medium   |
| D14 | A nested probe can misattribute an outer patch's event.                                         | src/engine/fold/contribution.ts:129 (contribution) |     2 |     1 | medium   |
| D15 | A full-turn change is treated as motion on scalar angle channels                                | src/engine/fold/contribution.ts:582 (slopeFor)     |     3 |     1 | low      |
| D16 | An extra delta field can crash a fade that waits for rest                                       | src/engine/fold/contribution.ts:609 (isRest)       |     3 |     1 | medium   |
| D17 | Pausing an owner can advance a frozen child's state past its end                                | src/engine/fold/contribution.ts:273 (endFor)       |     3 |     1 | medium   |
| D18 | Blank poses put the __proto__ channel ahead of kit channels declared before it                  | src/engine/fold/blank.ts:29 (blanks)               |     4 |     3 | low      |
| D19 | A keys voice drops numeric stops on the __proto__ channel                                       | src/engine/fold/contribution.ts:262 (keyed)        |     4 |     3 | low      |
| D20 | A retarget cannot save a numeric __proto__ channel as its starting value                        | src/engine/fold/contribution.ts:517 (baseFor)      |     4 |     2 | low      |
| D21 | Blank pose creation calls a custom channel copier with the wrong receiver                       | src/engine/fold/blank.ts:31 (blanks)               |     4 |     2 | medium   |
| D22 | In reduced-motion mode, fixed stepping replays time it has already covered                      | src/engine/fold/contribution.ts:392 (tick)         |     4 |     2 | medium   |
| D23 | A nested probe of the same voice overwrites the outer callback's setting                        | src/engine/fold/weigh.ts:33 (prime)                |     4 |     1 | medium   |
| D24 | Fixed-step send history grows without bound while a paused voice is scrubbed through its handle | src/engine/fold/contribution.ts:462 (logSend)      |     4 |     2 | medium   |
| D25 | A delayed track under a nonlinear remap leaves at the wrong speed                               | src/engine/fold/contribution.ts:594 (slopeFor)     |     4 |     1 | medium   |
| D26 | Probing the same subject twice in one frame can change a stepped voice's weight                 | src/engine/fold/contribution.ts:138 (contribution) |     5 |     2 | medium   |
| D27 | Turning reduced motion off replays fixed steps that a reduced-motion sample already covered     | src/engine/fold/contribution.ts:186 (contribution) |     6 |     1 | medium   |
| D28 | Fixed-step catch-up rewrites elapsed times from before a rate change using the new rate         | src/engine/fold/contribution.ts:412 (tick)         |     6 |     1 | medium   |
| D29 | A changed level reweights a cached function result that was computed at the old weight          | src/engine/fold/contribution.ts:145 (contribution) |     6 |     1 | medium   |
| D30 | An owner's level weight stays stale when the level changes between probes                       | src/engine/fold/weigh.ts:138 (ownerBase)           |     6 |     1 | medium   |
| D31 | A dry fold overwrites the weight already reported for a probed subject                          | src/engine/fold/contribution.ts:700 (read)         |     6 |     1 | medium   |
