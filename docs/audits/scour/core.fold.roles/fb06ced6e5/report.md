# core.fold.roles: saturation

Repeated blind reviews of the area `core.fold.roles` (6 files, 671 lines) at the frozen commit
`fb06ced6e5`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: the next defect would cost about $0.49, over the limit of $0.44 (4× the $0.11 going rate). The next defect should cost about $0.49. `skulkr ledger report core.fold.roles` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        9 |   9 |        9 |   9 |   0 |          – |      – |        – | $0.35 |    $0.04 |     3.1 |
|   2 | codex  |        8 |   1 |       10 |   5 |   5 |       11.3 |    1.3 |    11.1% | $0.29 |    $0.06 |     2.6 |
|   3 | codex  |        9 |   2 |       12 |   6 |   2 |       18.0 |    6.0 |    20.5% | $0.42 |    $0.09 |     2.8 |
|   4 | codex  |        4 |   3 |       15 |   9 |   2 |       30.2 |   15.2 |    31.4% | $0.58 |    $0.11 |     3.3 |
|   5 | codex  |        3 |   1 |       16 |   9 |   3 |       26.8 |   10.8 |    28.6% | $0.74 |    $0.15 |     3.5 |
|   6 | codex  |        3 |   1 |       17 |   9 |   4 |       25.4 |    8.4 |    26.4% | $0.53 |    $0.17 |     2.6 |
|   7 | codex  |        4 |   4 |       21 |  13 |   4 |       39.1 |   18.1 |    35.7% | $0.36 |    $0.15 |     1.9 |
|   8 | codex  |        6 |   3 |       24 |  13 |   7 |       34.6 |   10.6 |    28.9% | $0.38 |    $0.15 |     2.5 |
|   9 | codex  |        5 |   0 |       24 |  11 |   6 |       33.0 |    9.0 |    22.0% | $0.41 |    $0.17 |     2.4 |
|  10 | codex  |        5 |   0 |       24 |  11 |   4 |       37.6 |   13.6 |    20.8% | $0.37 |    $0.18 |     1.9 |
|  11 | codex  |        8 |   4 |       28 |  15 |   4 |       53.6 |   25.6 |    25.0% | $0.36 |    $0.17 |     2.1 |
|  12 | codex  |        4 |   4 |       32 |  19 |   4 |       73.4 |   41.4 |    30.0% | $0.46 |    $0.16 |     2.5 |
|  13 | codex  |        3 |   1 |       33 |  18 |   6 |       57.9 |   24.9 |    26.6% | $0.50 |    $0.17 |     2.8 |
|  14 | codex  |        2 |   0 |       33 |  17 |   6 |       55.4 |   22.4 |    24.4% | $0.42 |    $0.19 |     2.7 |
|  15 | codex  |        3 |   1 |       34 |  18 |   4 |       71.8 |   37.8 |    25.3% | $0.46 |    $0.19 |     2.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |        6 |        8.3 |    2.3 |    18.8% |       – |
| all sources | Chao2     |        15 |       34 |       15.0 |   37.8 |    25.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                        | where                                            | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------|------:|------:|----------|
| D1  | Role bands stay latched when a role stops writing a channel                                                                   | src/engine/fold/roles/roles.ts:116 (foldRoles)   |     1 |     3 | medium   |
| D2  | An exception can leave axis-weight marks set for the next fold                                                                | src/engine/fold/roles/role.ts:102 (foldRole)     |     1 |     2 | low      |
| D3  | A nested probe can overwrite a contribution the outer role fold already gathered                                              | src/engine/fold/roles/roles.ts:87 (foldRoles)    |     1 |     2 | medium   |
| D4  | A role can move past an intervening override when its first member leaves a bound                                             | src/engine/fold/roles/roles.ts:77 (foldRoles)    |     1 |     1 | medium   |
| D5  | A subject retains band entries for every role name it has ever seen                                                           | src/engine/fold/roles/roles.ts:143 (foldRoles)   |     1 |     3 | medium   |
| D6  | The flat numeric role can overflow while averaging finite values                                                              | src/engine/fold/roles/rolefold.ts:94 (role)      |     1 |     3 | low      |
| D7  | Mutating a reused cue spec can make the role count disagree with the voices                                                   | src/engine/fold/roles/roster.ts:14 (tally)       |     1 |     1 | medium   |
| D8  | A NaN weight from one role member hides other members with valid weights                                                      | src/engine/fold/roles/role.ts:106 (foldRole)     |     1 |     3 | medium   |
| D9  | Flat roles ignore independent weights on mixed scalar vectors                                                                 | src/engine/fold/roles/rolefold.ts:53 (role)      |     1 |     1 | medium   |
| D10 | A wide flat role loses one-element array members.                                                                             | src/engine/fold/roles/rolefold.ts:187 (byMember) |     2 |     1 | low      |
| D11 | Unsharing an earlier voice during a patch read skips a later sharer.                                                          | src/engine/fold/roles/roles.ts:75 (foldRoles)    |     3 |     1 | medium   |
| D12 | An angle in a mixed scalar vector is folded in cue order.                                                                     | src/engine/fold/roles/role.ts:121 (foldRole)     |     3 |     1 | medium   |
| D13 | A role that writes a vector containing an angle throws when one of its members has no rest value                              | src/engine/fold/roles/role.ts:144 (foldRole)     |     4 |     2 | medium   |
| D14 | A flat role fold can overwrite an axis in a shared buffer before that axis has been read                                      | src/engine/fold/roles/rolefold.ts:103 (role)     |     4 |     2 | low      |
| D15 | A voice that an earlier patch unshared drops out of the current role fold                                                     | src/engine/fold/roles/roles.ts:79 (foldRoles)    |     4 |     1 | medium   |
| D16 | A subject that spends a frame with no role members keeps its old band, and a role that returns later picks up that stale band | src/engine/fold/roles/roles.ts:122 (foldRoles)   |     5 |     1 | medium   |
| D17 | A role can fold at a member's place before that member has started for the subject                                            | src/engine/fold/roles/roles.ts:82 (foldRoles)    |     6 |     1 | medium   |
| D18 | A wide flat role can overwrite a later member's input before reading it                                                       | src/engine/fold/roles/rolefold.ts:229 (byMember) |     7 |     5 | medium   |
| D19 | Nesting an angle vector inside a flat role changes how its headings average                                                   | src/engine/fold/roles/rolefold.ts:216 (byMember) |     7 |     5 | medium   |
| D20 | An ordered color in a vector can make a sibling channel's lerp throw                                                          | src/engine/fold/roles/first.ts:49 (roleTravelOf) |     7 |     5 | medium   |
| D21 | A later channel throwing can leave a role's live band ahead of its history                                                    | src/engine/fold/roles/roles.ts:239 (foldRoles)   |     7 |     1 | medium   |
| D22 | Layered angle runs change the role's cancellation result when the lower layer rotates                                         | src/engine/fold/roles/layerfold.ts:121 (layered) |     8 |     4 | medium   |
| D23 | A nested probe can remove a later sharer from the current role fold                                                           | src/engine/fold/roles/roles.ts:92 (foldRoles)    |     8 |     3 | medium   |
| D24 | A seek back can restore a role band that switched off in a silent frame                                                       | src/engine/fold/roles/roles.ts:160 (foldRoles)   |     8 |     1 | medium   |
| D25 | A vector's stock last member can lose to lighter alternatives                                                                 | src/engine/fold/roles/role.ts:172 (foldRole)     |    11 |     1 | medium   |
| D26 | A dry zero-weight read leaves an ungrouped voice's band on in a role mix                                                      | src/engine/fold/roles/roles.ts:99 (foldRoles)    |    11 |     1 | medium   |
| D27 | A role can overwrite one channel's lerp result while resolving another channel                                                | src/engine/fold/roles/role.ts:182 (foldRole)     |    11 |     1 | medium   |
| D28 | A role rejects short scalar vectors that the same mix normally fills from rest                                                | src/engine/fold/roles/role.ts:144 (foldRole)     |    11 |     1 | medium   |
| D29 | A single role member bypasses replacement color width validation                                                              | src/engine/fold/roles/role.ts:144 (foldRole)     |    12 |     3 | medium   |
| D30 | An ordered color member bypasses the enclosing vector's custom lerp                                                           | src/engine/fold/roles/first.ts:37 (roleTravelOf) |    12 |     3 | medium   |
| D31 | Reentering a flat packed role overwrites axes already computed by the outer fold                                              | src/engine/fold/roles/rolefold.ts:189 (byMember) |    12 |     3 | medium   |
| D32 | A retained projection can inherit a role band from a later live frame                                                         | src/engine/fold/roles/roles.ts:128 (foldRoles)   |    12 |     1 | medium   |
| D33 | A historical read can revive a role band that a different lead switched off                                                   | src/engine/fold/roles/roles.ts:194 (foldRoles)   |    13 |     1 | medium   |
| D34 | Packing an ordered color freezes its role interpolation before the mix is made                                                | src/engine/fold/roles/first.ts:37 (roleTravelOf) |    15 |     1 | medium   |
