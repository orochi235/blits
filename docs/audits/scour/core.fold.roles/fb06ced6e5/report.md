# core.fold.roles: saturation

Repeated blind reviews of the area `core.fold.roles` (4 files, 671 lines) at the frozen commit
`fb06ced6e5`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.39. `skulkr scour report core.fold.roles` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        9 |   9 |        9 |   9 |   0 |          – |      – |        – | $0.35 |    $0.04 |     3.1 |
|   2 | codex  |        8 |   1 |       10 |   4 |   6 |       10.7 |    0.7 |     6.3% | $0.29 |    $0.06 |     2.6 |
|   3 | codex  |        9 |   2 |       12 |   5 |   2 |       16.2 |    4.2 |    14.9% | $0.42 |    $0.09 |     2.8 |
|   4 | codex  |        4 |   3 |       15 |   8 |   2 |       27.0 |   12.0 |    24.5% | $0.58 |    $0.11 |     3.3 |
|   5 | codex  |        3 |   1 |       16 |   7 |   4 |       20.9 |    4.9 |    17.6% | $0.74 |    $0.15 |     3.5 |
|   6 | codex  |        3 |   1 |       17 |   7 |   5 |       21.1 |    4.1 |    16.0% | $0.53 |    $0.17 |     2.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |         6 |       17 |        6.0 |    4.1 |    16.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                        | where                                            | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------|------:|------:|----------|
| D1  | Role bands stay latched when a role stops writing a channel                                                                   | src/engine/fold/roles/roles.ts:116 (foldRoles)   |     1 |     5 | medium   |
| D2  | An exception can leave axis-weight marks set for the next fold                                                                | src/engine/fold/roles/role.ts:102 (foldRole)     |     1 |     2 | low      |
| D3  | A nested probe can overwrite a contribution the outer role fold already gathered                                              | src/engine/fold/roles/roles.ts:87 (foldRoles)    |     1 |     2 | medium   |
| D4  | A role can move past an intervening override when its first member leaves a bound                                             | src/engine/fold/roles/roles.ts:77 (foldRoles)    |     1 |     2 | medium   |
| D5  | A subject retains band entries for every role name it has ever seen                                                           | src/engine/fold/roles/roles.ts:143 (foldRoles)   |     1 |     3 | medium   |
| D6  | The flat numeric role can overflow while averaging finite values                                                              | src/engine/fold/roles/rolefold.ts:94 (role)      |     1 |     3 | low      |
| D7  | Mutating a reused cue spec can make the role count disagree with the voices                                                   | src/engine/fold/roles/roster.ts:14 (tally)       |     1 |     1 | medium   |
| D8  | A NaN weight from one role member hides other members with valid weights                                                      | src/engine/fold/roles/role.ts:106 (foldRole)     |     1 |     3 | medium   |
| D9  | Flat roles ignore independent weights on mixed scalar vectors                                                                 | src/engine/fold/roles/rolefold.ts:53 (role)      |     1 |     3 | medium   |
| D10 | A wide flat role loses one-element array members.                                                                             | src/engine/fold/roles/rolefold.ts:187 (byMember) |     2 |     1 | low      |
| D11 | Unsharing an earlier voice during a patch read skips a later sharer.                                                          | src/engine/fold/roles/roles.ts:75 (foldRoles)    |     3 |     1 | medium   |
| D12 | An angle in a mixed scalar vector is folded in cue order.                                                                     | src/engine/fold/roles/role.ts:121 (foldRole)     |     3 |     1 | medium   |
| D13 | A role that writes a vector containing an angle throws when one of its members has no rest value                              | src/engine/fold/roles/role.ts:144 (foldRole)     |     4 |     2 | medium   |
| D14 | A flat role fold can overwrite an axis in a shared buffer before that axis has been read                                      | src/engine/fold/roles/rolefold.ts:103 (role)     |     4 |     2 | low      |
| D15 | A voice that an earlier patch unshared drops out of the current role fold                                                     | src/engine/fold/roles/roles.ts:79 (foldRoles)    |     4 |     1 | medium   |
| D16 | A subject that spends a frame with no role members keeps its old band, and a role that returns later picks up that stale band | src/engine/fold/roles/roles.ts:122 (foldRoles)   |     5 |     1 | medium   |
| D17 | A role can fold at a member's place before that member has started for the subject                                            | src/engine/fold/roles/roles.ts:82 (foldRoles)    |     6 |     1 | medium   |
