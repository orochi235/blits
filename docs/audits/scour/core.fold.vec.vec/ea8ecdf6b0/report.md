# core.fold.vec.vec: saturation

Repeated blind reviews of the area `core.fold.vec.vec` (2 files, 513 lines) at the frozen commit
`ea8ecdf6b0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: the next defect would cost about $0.44, over the limit of $0.44 (4× the $0.11 going rate). The next defect should cost about $0.44. `skulkr ledger report core.fold.vec.vec` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.30 |    $0.15 |     2.1 |
|   2 | codex  |        2 |   2 |        4 |   4 |   0 |        7.0 |    3.0 |    60.0% | $0.28 |    $0.14 |     1.7 |
|   3 | codex  |        2 |   0 |        4 |   2 |   2 |        4.7 |    0.7 |    16.7% | $0.30 |    $0.22 |     1.8 |
|   4 | codex  |        2 |   1 |        5 |   3 |   1 |        6.1 |    1.1 |    30.7% | $0.26 |    $0.23 |     1.9 |
|   5 | codex  |        2 |   0 |        5 |   3 |   0 |        7.4 |    2.4 |    24.0% | $0.35 |    $0.30 |     2.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        16 |       18 |       30.7 |   12.7 |    23.9% |       – |
| all sources | Chao2     |        16 |       18 |        5.0 |   12.7 |    23.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                               | where                                             | first | codex | severity |
|-----|--------------------------------------------------------------------------------------|---------------------------------------------------|------:|------:|----------|
| D1  | A one-element array member is passed to its channel as a scalar                      | src/engine/fold/vec/vec.ts:163 (vec)              |     – |     0 | medium   |
| D2  | A rest-less vector loses its width when composed                                     | src/engine/fold/vec/vec.ts:34 (vecOf)             |     – |     0 | medium   |
| D3  | Reentering vector arithmetic during a member callback overwrites its input           | src/engine/fold/vec/vecwide.ts:100 (lerpTo)       |     – |     0 | low      |
| D4  | A vector drops the receiver of a custom scale method                                 | src/engine/fold/vec/vec.ts:36 (vecOf)             |     – |     0 | medium   |
| D5  | Vector padding turns a compact ink contribution into zero coverage                   | src/engine/fold/vec/vecwide.ts:36 (cut)           |     – |     0 | medium   |
| D6  | An infinite dynamic width hangs vector construction                                  | src/engine/fold/vec/vec.ts:34 (vecOf)             |     – |     0 | low      |
| D7  | A compact ink value consumes the scalar right after it in the wide fold              | src/engine/fold/vec/vecwide.ts:168 (vecWide fold) |     – |     0 | medium   |
| D8  | The vec overload treats a rest-less array replacement as a single scalar member      | src/engine/fold/vec/vec.ts:172 (vec overload)     |     – |     0 | medium   |
| D9  | Repeated vectors keep using a member's old scale callback after it has been replaced | src/engine/fold/vec/vec.ts:47 (vecOf)             |     – |     0 | medium   |
| D10 | A wide vector keeps using a member's old lerp after it has been replaced             | src/engine/fold/vec/vecwide.ts:104 (lerpTo)       |     – |     0 | medium   |
| D11 | A packed custom fold receives an accumulator that its copier did not initialize      | src/engine/fold/vec/vecwide.ts:173 (vecWide fold) |     – |     0 | medium   |
| D12 | A vector's stock last member can lose to a lighter role alternative                  | src/engine/fold/vec/vec.ts:222 (vecNarrow lerpTo) |     – |     0 | medium   |
| D13 | A vector role can spend several ordered color layers on one role                     | src/engine/fold/vec/vecwide.ts:185 (vecWide)      |     – |     0 | medium   |
| D14 | Packing an array mean without a width passes individual numbers to its array lerp    | src/engine/fold/vec/vec.ts:208 (vec)              |     1 |     4 | medium   |
| D15 | Retargeting a packed replacement axis can invent an intermediate mode                | src/engine/fold/vec/vecwide.ts:186 (vecWide)      |     1 |     3 | medium   |
| D16 | A wide vector's lane fold ignores a customized angle scale                           | src/engine/fold/vec/vecwide.ts:208 (vecWide)      |     2 |     1 | medium   |
| D17 | A conditional replacement member can silently shrink the vector                      | src/engine/fold/vec/vec.ts:185 (vec)              |     2 |     1 | medium   |
| D18 | A packed custom fold without a copier gets the same accumulator on later calls       | src/engine/fold/vec/vecwide.ts:175 (vecWide)      |     4 |     1 | medium   |
