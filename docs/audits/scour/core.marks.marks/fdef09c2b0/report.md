# core.marks.marks: saturation

Repeated blind reviews of the area `core.marks.marks` (5 files, 900 lines) at the frozen commit
`fdef09c2b0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (17.6%). The next defect should cost about $0.15. `skulkr scour report core.marks.marks` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       15 |  15 |       15 |  15 |   0 |          – |      – |        – | $0.35 |    $0.02 |     2.8 |
|   2 | codex  |       12 |   4 |       19 |  11 |   8 |       22.8 |    3.8 |    16.6% | $0.38 |    $0.04 |     2.8 |
|   3 | codex  |        8 |   0 |       19 |   8 |   6 |       22.6 |    3.6 |    13.1% | $0.31 |    $0.05 |     2.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       19 |       23.4 |    4.4 |    17.6% |       – |
| all sources | Chao2     |         6 |       19 |        3.0 |    4.4 |    17.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                  | where                                           | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------|-------------------------------------------------|------:|------:|----------|
| D1  | A future arc can throw after its owner has already been cued                                            | src/engine/marks/arc-cue.ts:87 (cueArc)         |     1 |     3 | medium   |
| D2  | A final arc part publishes marks past the lifetime of the arc                                           | src/engine/marks/arcs.ts:163 (partEnd)          |     1 |     3 | medium   |
| D3  | A last-frame freeze on the opposite edge makes a scheduled fade start after the voice should have ended | src/engine/marks/marks.ts:97 (outrunsFade)      |     1 |     2 | medium   |
| D4  | A voice can list full fade-in after its natural fade has already begun                                  | src/engine/marks/marks.ts:102 (inOf)            |     1 |     2 | medium   |
| D5  | An arc lists a full fade-in after it has been cut                                                       | src/engine/marks/arcs.ts:195 (arcMark)          |     1 |     3 | medium   |
| D6  | A dropped mix's named announcement still appears in a sibling mix's marks                               | src/engine/marks/listed.ts:12 (listed)          |     1 |     2 | medium   |
| D7  | Moving a plain owner's pending start leaves its children's indexed marks stale                          | src/engine/marks/marked.ts:59 (MarkIndex.touch) |     1 |     1 | medium   |
| D8  | Retiming an owner leaves indexed marks stale for its retired children                                   | src/engine/marks/marked.ts:50 (MarkIndex.touch) |     1 |     2 | medium   |
| D9  | An arc can retire late when a frame crosses its end and a later instant fade                            | src/engine/marks/arcs.ts:172 (retireArc)        |     1 |     3 | medium   |
| D10 | Pausing an arc during its exit fade can switch its pose back to active                                  | src/engine/marks/arcs.ts:44 (cutsHold)          |     1 |     2 | medium   |
| D11 | Anchoring an arc's in mark places the start without allowing time for enter                             | src/engine/marks/arc-cue.ts:98 (cueArc)         |     1 |     1 | medium   |
| D12 | A reached inner mark is replaced with a different timestamp after a rate change                         | src/engine/marks/marks.ts:135 (insideOf)        |     1 |     1 | medium   |
| D13 | Returning to normal motion mid-blend cannot restore an arc part retired under reduced motion            | src/engine/marks/arcs.ts:144 (settleArcs)       |     1 |     1 | low      |
| D14 | An arc retired by an ancestor still lists later coast and out marks                                     | src/engine/marks/arcs.ts:204 (arcMark)          |     1 |     1 | medium   |
| D15 | A fade ending exactly at the arc's natural end resolves played as false                                 | src/engine/marks/arcs.ts:175 (retireArc)        |     1 |     3 | low      |
| D16 | A fade started during enter can switch the arc to active before the fade ends.                          | src/engine/marks/arcs.ts:52 (heldOf)            |     2 |     1 | medium   |
| D17 | Arc parts omit known end marks until retirement.                                                        | src/engine/marks/marks.ts:77 (markOf)           |     2 |     1 | medium   |
| D18 | Reversing a fade before full weight leaves the in mark at its original time.                            | src/engine/marks/marks.ts:102 (inOf)            |     2 |     1 | medium   |
| D19 | A nested voice running forward through two reversals reports the wrong custom mark time.                | src/engine/marks/marks.ts:141 (insideOf)        |     2 |     2 | medium   |
