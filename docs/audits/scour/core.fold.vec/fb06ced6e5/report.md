# core.fold.vec: saturation

Repeated blind reviews of the area `core.fold.vec` (6 files, 960 lines) at the frozen commit
`fb06ced6e5`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D23 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.34. `skulkr ledger report core.fold.vec` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.21 |    $0.02 |     2.1 |
|   2 | codex  |       11 |   2 |       12 |   2 |  10 |       12.1 |    0.1 |     0.8% | $0.26 |    $0.04 |     2.2 |
|   3 | codex  |       11 |   2 |       14 |   3 |   3 |       15.0 |    1.0 |     4.5% | $0.25 |    $0.05 |     2.5 |
|   4 | codex  |        6 |   6 |       20 |   9 |   3 |       30.1 |   10.1 |    18.9% | $0.47 |    $0.06 |     2.2 |
|   5 | codex  |        6 |   1 |       21 |   5 |   8 |       22.3 |    1.3 |     6.2% | $0.42 |    $0.08 |     2.3 |
|   6 | codex  |        6 |   0 |       21 |   3 |   6 |       21.6 |    0.6 |     3.3% | $0.47 |    $0.10 |     2.3 |
|   7 | codex  |        8 |   8 |       29 |  11 |   6 |       37.6 |    8.6 |    15.8% | $0.45 |    $0.09 |     3.0 |
|   8 | codex  |        6 |   3 |       32 |  11 |   9 |       37.9 |    5.9 |    13.7% | $0.39 |    $0.09 |     2.7 |
|   9 | codex  |        5 |   0 |       32 |   9 |   8 |       36.5 |    4.5 |    10.5% | $0.30 |    $0.10 |     2.4 |
|  10 | codex  |        5 |   0 |       32 |   8 |   8 |       35.6 |    3.6 |     8.7% | $0.32 |    $0.11 |     1.8 |
|  11 | codex  |        4 |   2 |       34 |  10 |   8 |       39.7 |    5.7 |    10.9% | $0.35 |    $0.11 |     2.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       13 |       22.8 |    9.8 |    21.9% |       – |
| all sources | Chao2     |        11 |       34 |       11.0 |    5.7 |    10.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                         | where                                                           | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------|------:|------:|----------|
| D1  | A one-element array member is passed to its channel as a scalar                                                | src/engine/fold/vec/vec.ts:163 (vec)                            |     1 |     3 | medium   |
| D2  | A rest-less vector loses its width when composed                                                               | src/engine/fold/vec/vec.ts:34 (vecOf)                           |     1 |     3 | medium   |
| D3  | A mixed-arithmetic vector loses circular averaging in roles                                                    | src/engine/fold/vec/axes.ts:55 (turnOf)                         |     1 |     3 | medium   |
| D4  | Axis-weighted roles interpolate a heading sequentially when a quaternion shares the vector                     | src/engine/fold/vec/axes.ts:241 (resolveMembers)                |     1 |     2 | medium   |
| D5  | A composed motion applies the length threshold separately to each stretch                                      | src/engine/fold/vec/memberspace.ts:55 (spaceOfMembers)          |     1 |     3 | medium   |
| D6  | A nested angle takes the long route in a motion                                                                | src/engine/fold/vec/members.ts:126 (memberTurns)                |     1 |     3 | medium   |
| D7  | Replacing a motion on a nested quaternion sums its component rates                                             | src/engine/fold/vec/members.ts:114 (rotationsOf)                |     1 |     3 | medium   |
| D8  | Rest checks miss equivalent rotations and angles inside nested vectors                                         | src/engine/fold/vec/members.ts:77 (restsIn)                     |     1 |     3 | medium   |
| D9  | A zero-width member can hide a wide member from axis folding                                                   | src/engine/fold/vec/members.ts:27 (isWide)                      |     1 |     3 | low      |
| D10 | Reentering vector arithmetic during a member callback overwrites its input                                     | src/engine/fold/vec/vecwide.ts:100 (lerpTo)                     |     1 |     2 | low      |
| D11 | A vector drops the receiver of a custom scale method                                                           | src/engine/fold/vec/vec.ts:36 (vecOf)                           |     2 |     1 | medium   |
| D12 | Vector padding turns a compact ink contribution into zero coverage                                             | src/engine/fold/vec/vecwide.ts:36 (cut)                         |     2 |     2 | medium   |
| D13 | A width mismatch in one member disables another member's motion space                                          | src/engine/fold/vec/memberspace.ts:27 (spaceOfMembers)          |     3 |     1 | medium   |
| D14 | An infinite dynamic width hangs vector construction                                                            | src/engine/fold/vec/vec.ts:34 (vecOf)                           |     3 |     1 | low      |
| D15 | A role throws when a vector holds both a heading and a replacement member                                      | src/engine/fold/vec/axes.ts:174 (resolve)                       |     4 |     3 | medium   |
| D16 | Nested heading axes are blended by a running lerp instead of a circular mean in roles                          | src/engine/fold/vec/axes.ts:252 (resolveMembers)                |     4 |     3 | medium   |
| D17 | A length-settled spring snaps while the combined translation and rotation are still outside tolerance          | src/engine/fold/vec/memberspace.ts:94 (solve)                   |     4 |     3 | medium   |
| D18 | A quaternion's position changes when a straight axis snaps                                                     | src/engine/fold/vec/memberspace.ts:74 (solve)                   |     4 |     2 | medium   |
| D19 | A compact ink value consumes the scalar right after it in the wide fold                                        | src/engine/fold/vec/vecwide.ts:168 (vecWide fold)               |     4 |     3 | medium   |
| D20 | The vector overload accepts a fixed-tuple replacement member whose width it cannot lay out                     | src/engine/fold/vec/members.ts:28 (arrayMember)                 |     4 |     2 | medium   |
| D21 | A five-axis ink member inside a vec loses its hue motion                                                       | src/engine/fold/vec/memberspace.ts:37 (spaceOfMembers)          |     5 |     2 | medium   |
| D22 | With axis weights, a compact ink value consumes the next vector member when members are folded apart           | src/engine/fold/vec/axes.ts:96 (foldMembersApart)               |     7 |     1 | medium   |
| D23 | The vec overload treats a rest-less array replacement as a single scalar member                                | src/engine/fold/vec/vec.ts:172 (vec overload)                   |     7 |     5 | medium   |
| D24 | A heading in the vector makes a role skip its replacing ink member's hue interpolation                         | src/engine/fold/vec/axes.ts:221 (resolveMembers)                |     7 |     4 | medium   |
| D25 | Repeated vectors keep using a member's old scale callback after it has been replaced                           | src/engine/fold/vec/vec.ts:47 (vecOf)                           |     7 |     1 | medium   |
| D26 | A wide vector keeps using a member's old lerp after it has been replaced                                       | src/engine/fold/vec/vecwide.ts:104 (lerpTo)                     |     7 |     2 | medium   |
| D27 | A packed custom fold receives an accumulator that its copier did not initialize                                | src/engine/fold/vec/vecwide.ts:173 (vecWide fold)               |     7 |     1 | medium   |
| D28 | A mixed rotation drift stops below-threshold parts even when their joint speed exceeds settle                  | src/engine/fold/vec/memberspace.ts:211 (spaceOfMembers release) |     7 |     4 | medium   |
| D29 | A vector's stock last member can lose to a lighter role alternative                                            | src/engine/fold/vec/vec.ts:222 (vecNarrow lerpTo)               |     7 |     1 | medium   |
| D30 | A wide vector accepts a short contribution on the axis-weighted path                                           | src/engine/fold/vec/axes.ts:103 (foldMembersApart)              |     8 |     2 | medium   |
| D31 | A vector drops a member's custom test for being at rest                                                        | src/engine/fold/vec/members.ts:107 (restsIn)                    |     8 |     4 | medium   |
| D32 | A vector role can spend several ordered color layers on one role                                               | src/engine/fold/vec/vecwide.ts:185 (vecWide)                    |     8 |     1 | medium   |
| D33 | Grouping a sum and a replacement inside a heading vector turns the sum into a replacement when a role resolves | src/engine/fold/vec/axes.ts:198 (resolveMembers)                |    11 |     1 | medium   |
| D34 | A packed ordered ink tween interpolates the stored RGB layers instead of turning the hue                       | src/engine/fold/vec/memberspace.ts:65 (spaceOfMembers)          |    11 |     1 | medium   |
