# core.fold.vec.members: saturation

Repeated blind reviews of the area `core.fold.vec.members` (4 files, 800 lines) at the frozen commit
`ea8ecdf6b0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D24 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.40. `skulkr ledger report core.fold.vec.members` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   3 |        3 |   3 |   0 |          – |      – |        – | $0.36 |    $0.12 |     2.9 |
|   2 | codex  |        4 |   3 |        7 |   7 |   0 |       17.5 |   10.5 |    75.0% | $0.34 |    $0.10 |     2.0 |
|   3 | codex  |        3 |   2 |        9 |   8 |   1 |       18.3 |    9.3 |    71.1% | $0.38 |    $0.12 |     2.7 |
|   4 | codex  |        4 |   1 |       10 |   7 |   2 |       19.2 |    9.2 |    42.0% | $0.44 |    $0.15 |     3.3 |
|   5 | codex  |        7 |   2 |       12 |   6 |   4 |       15.6 |    3.6 |    21.4% | $0.54 |    $0.17 |     4.1 |
|   6 | codex  |        2 |   0 |       12 |   6 |   4 |       15.8 |    3.8 |    20.6% | $0.43 |    $0.21 |     2.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        17 |       32 |       36.2 |    4.2 |    10.5% |       – |
| all sources | Chao2     |        17 |       32 |        6.0 |    4.2 |    10.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                         | where                                                           | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------|------:|------:|----------|
| D1  | A mixed-arithmetic vector loses circular averaging in roles                                                    | src/engine/fold/vec/axes.ts:55 (turnOf)                         |     – |     0 | medium   |
| D2  | Axis-weighted roles interpolate a heading sequentially when a quaternion shares the vector                     | src/engine/fold/vec/axes.ts:241 (resolveMembers)                |     – |     0 | medium   |
| D3  | A composed motion applies the length threshold separately to each stretch                                      | src/engine/fold/vec/memberspace.ts:55 (spaceOfMembers)          |     – |     0 | medium   |
| D4  | A nested angle takes the long route in a motion                                                                | src/engine/fold/vec/members.ts:126 (memberTurns)                |     – |     0 | medium   |
| D5  | Replacing a motion on a nested quaternion sums its component rates                                             | src/engine/fold/vec/members.ts:114 (rotationsOf)                |     – |     0 | medium   |
| D6  | Rest checks miss equivalent rotations and angles inside nested vectors                                         | src/engine/fold/vec/members.ts:77 (restsIn)                     |     – |     0 | medium   |
| D7  | A zero-width member can hide a wide member from axis folding                                                   | src/engine/fold/vec/members.ts:27 (isWide)                      |     – |     0 | low      |
| D8  | A width mismatch in one member disables another member's motion space                                          | src/engine/fold/vec/memberspace.ts:27 (spaceOfMembers)          |     – |     0 | medium   |
| D9  | A role throws when a vector holds both a heading and a replacement member                                      | src/engine/fold/vec/axes.ts:174 (resolve)                       |     – |     0 | medium   |
| D10 | Nested heading axes are blended by a running lerp instead of a circular mean in roles                          | src/engine/fold/vec/axes.ts:252 (resolveMembers)                |     – |     0 | medium   |
| D11 | A length-settled spring snaps while the combined translation and rotation are still outside tolerance          | src/engine/fold/vec/memberspace.ts:94 (solve)                   |     – |     0 | medium   |
| D12 | A quaternion's position changes when a straight axis snaps                                                     | src/engine/fold/vec/memberspace.ts:74 (solve)                   |     – |     0 | medium   |
| D13 | The vector overload accepts a fixed-tuple replacement member whose width it cannot lay out                     | src/engine/fold/vec/members.ts:28 (arrayMember)                 |     – |     0 | medium   |
| D14 | A five-axis ink member inside a vec loses its hue motion                                                       | src/engine/fold/vec/memberspace.ts:37 (spaceOfMembers)          |     – |     0 | medium   |
| D15 | With axis weights, a compact ink value consumes the next vector member when members are folded apart           | src/engine/fold/vec/axes.ts:96 (foldMembersApart)               |     – |     0 | medium   |
| D16 | A heading in the vector makes a role skip its replacing ink member's hue interpolation                         | src/engine/fold/vec/axes.ts:221 (resolveMembers)                |     2 |     1 | medium   |
| D17 | A mixed rotation drift stops below-threshold parts even when their joint speed exceeds settle                  | src/engine/fold/vec/memberspace.ts:211 (spaceOfMembers release) |     – |     0 | medium   |
| D18 | A wide vector accepts a short contribution on the axis-weighted path                                           | src/engine/fold/vec/axes.ts:103 (foldMembersApart)              |     – |     0 | medium   |
| D19 | A vector drops a member's custom test for being at rest                                                        | src/engine/fold/vec/members.ts:107 (restsIn)                    |     – |     0 | medium   |
| D20 | Grouping a sum and a replacement inside a heading vector turns the sum into a replacement when a role resolves | src/engine/fold/vec/axes.ts:198 (resolveMembers)                |     – |     0 | medium   |
| D21 | A packed ordered ink tween interpolates the stored RGB layers instead of turning the hue                       | src/engine/fold/vec/memberspace.ts:65 (spaceOfMembers)          |     – |     0 | medium   |
| D22 | Packing a custom array channel that has no rest calls its arithmetic with numbers instead of arrays            | src/engine/fold/vec/members.ts:33 (arrayMember)                 |     1 |     1 | medium   |
| D23 | A role keeps using a packed ordered color's old interpolation after its channel is customized                  | src/engine/fold/vec/members.ts:85 (remember)                    |     1 |     2 | medium   |
| D24 | A packed affine drift can discard rotation whose speed is above the length threshold                           | src/engine/fold/vec/memberspace.ts:265 (spaceOfMembers release) |     1 |     5 | medium   |
| D25 | Member-resolved roles ignore the enclosing vector's fold                                                       | src/engine/fold/vec/axes.ts:244 (foldTaken)                     |     2 |     1 | medium   |
| D26 | A moving rotation can make a nearby straight axis snap early                                                   | src/engine/fold/vec/memberspace.ts:196 (spaceOfMembers, solve)  |     2 |     1 | medium   |
| D27 | Packed transforms after the first 24 lose their retarget form                                                  | src/engine/fold/vec/memberspace.ts:82 (spaceOfMembers)          |     2 |     2 | low      |
| D28 | A role member with zero axis weights can change how the other members blend                                    | src/engine/fold/vec/axes.ts:144 (markAxial)                     |     3 |     4 | medium   |
| D29 | Reading a packed ink tween from another tween's easing can overwrite the outer sample                          | src/engine/fold/vec/memberspace.ts:90 (spaceOfMembers)          |     3 |     2 | medium   |
| D30 | Resolving a nested heading can bypass the nested vector's custom interpolation                                 | src/engine/fold/vec/axes.ts:198 (resolveMembers)                |     4 |     2 | medium   |
| D31 | An undamped packed spring can report a finite landing bound when it can never land                             | src/engine/fold/vec/memberspace.ts:229 (lands)                  |     5 |     1 | low      |
| D32 | Memberwise role interpolation can feed a channel its own reusable output buffer                                | src/engine/fold/vec/axes.ts:232 (resolveMembers)                |     5 |     1 | medium   |
