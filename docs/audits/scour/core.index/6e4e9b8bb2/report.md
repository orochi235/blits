# core.index: saturation

Repeated blind reviews of the area `core.index` (9 files, 876 lines) at the frozen commit
`6e4e9b8bb2`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (12.2%). The next defect should cost about $0.13. `skulkr scour report core.index` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       20 |  20 |       20 |  20 |   0 |          – |      – |        – | $0.33 |    $0.02 |     2.4 |
|   2 | codex  |       17 |   5 |       25 |  12 |  13 |       27.8 |    2.8 |    10.0% | $0.26 |    $0.02 |     2.3 |
|   3 | codex  |       22 |   5 |       30 |  10 |   9 |       33.7 |    3.7 |     8.6% | $0.47 |    $0.04 |     3.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       30 |       35.2 |    5.2 |    12.2% |       – |
| all sources | Chao2     |         6 |       30 |        3.0 |    5.2 |    12.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                             | where                                                                                                 | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A warning suppresses a later error about the same object.                                          | src/warn.ts:24 (errorOnce)                                                                            |     1 |     2 | low      |
| D2  | checkPatch can miss subject mutation during state initialization                                   | src/testing.ts:109 (checkPatch)                                                                       |     1 |     2 | medium   |
| D3  | The second step run can overwrite the first result before comparison                               | src/testing.ts:155 (checkPatch)                                                                       |     1 |     1 | medium   |
| D4  | checkPatch misses undeclared writes observed only in its second run                                | src/testing.ts:144 (checkPatch)                                                                       |     1 |     3 | low      |
| D5  | snapshot throws for ordinary class instances with an inherited getter                              | src/testing/deep.ts:42 (snapshot)                                                                     |     1 |     3 | medium   |
| D6  | Deep checks miss changes to symbol and nonenumerable state                                         | src/testing/deep.ts:42 (snapshot), src/testing/deep.ts:79 (equal), src/testing/deep.ts:117 (sharedIn) |     1 |     3 | medium   |
| D7  | Deep equality treats sparse arrays of different lengths as equal                                   | src/testing/deep.ts:79 (equal)                                                                        |     1 |     2 | medium   |
| D8  | Deep equality treats signed zeros as interchangeable                                               | src/testing/deep.ts:59 (equal)                                                                        |     1 |     2 | low      |
| D9  | Clone check misses shared map keys                                                                 | src/testing/deep.ts:108 (sharedIn)                                                                    |     1 |     3 | medium   |
| D10 | Clone check misses backing memory shared by distinct views                                         | src/testing/deep.ts:117 (sharedIn)                                                                    |     1 |     3 | medium   |
| D11 | Clone check approves shared mutable children behind a frozen parent                                | src/testing/deep.ts:105 (sharedIn)                                                                    |     1 |     3 | medium   |
| D12 | Clone check misses source objects shared at different paths                                        | src/testing/deep.ts:102 (sharedIn)                                                                    |     1 |     3 | medium   |
| D13 | Snapshots of Node Buffers share the bytes they are supposed to preserve                            | src/testing/deep.ts:26 (snapshot)                                                                     |     1 |     3 | medium   |
| D14 | checkPatch can approve a clone that breaks aliasing inside state                                   | src/testing/deep.ts:61 (equal)                                                                        |     1 |     3 | medium   |
| D15 | Deep checks treat distinct regular expressions as equal                                            | src/testing/deep.ts:79 (equal)                                                                        |     1 |     3 | low      |
| D16 | A no-op patch can be accused of mutating a Map or Set subclass                                     | src/testing/deep.ts:29 (snapshot)                                                                     |     1 |     2 | medium   |
| D17 | checkPatch can call later phase samples with a timestamp earlier than the last step                | src/testing.ts:138 (checkPatch)                                                                       |     1 |     1 | medium   |
| D18 | Anchored show cues can change length after starting                                                | src/show.ts:156 (playKind)                                                                            |     1 |     2 | medium   |
| D19 | Structurally invalid show lengths are checked after earlier factories run                          | src/show.ts:77 (voicesOf), src/show.ts:220 (play)                                                     |     1 |     2 | medium   |
| D20 | An empty arc cue can create an open owner that never plays                                         | src/show.ts:124 (check)                                                                               |     1 |     3 | medium   |
| D21 | checkPatch calls step without binding the patch as its receiver                                    | src/testing.ts:124 (checkPatch)                                                                       |     2 |     2 | medium   |
| D22 | checkPatch misses writes to undeclared symbol channels                                             | src/testing.ts:147 (checkPatch)                                                                       |     2 |     1 | low      |
| D23 | Bare show anchors miss named cues when a kind supplies a score                                     | src/show.ts:159 (playKind)                                                                            |     2 |     1 | medium   |
| D24 | checkPatch samples zero-duration patches at phases they can never receive                          | src/testing.ts:132 (checkPatch)                                                                       |     2 |     2 | medium   |
| D25 | checkPatch throws on a null delta instead of returning a problem                                   | src/testing.ts:147 (checkPatch)                                                                       |     2 |     1 | low      |
| D26 | checkPatch misses subject mutations made by its final state runs after it has checked the subject. | src/testing.ts:152 (checkPatch)                                                                       |     3 |     1 | low      |
| D27 | checkPatch misses a shared mutable child returned by a state factory.                              | src/testing.ts:111 (checkPatch)                                                                       |     3 |     1 | medium   |
| D28 | The lean entry can retain lane code in a tree-shaken bundle.                                       | src/lean.ts:1 (mix)                                                                                   |     3 |     1 | medium   |
| D29 | onWake can observe a show before any of its cues are installed.                                    | src/show.ts:228 (play)                                                                                |     3 |     1 | medium   |
| D30 | checkPatch never exercises timestamp-dependent reads beyond time zero.                             | src/testing.ts:138 (checkPatch)                                                                       |     3 |     1 | low      |
