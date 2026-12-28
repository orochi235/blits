# core.deep: saturation

Repeated blind reviews of the area `core.deep` (1 file, 560 lines) at the frozen commit
`20d1678c89`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.96). The next defect should cost about $0.22. `skulkr ledger report core.deep` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   3 |        3 |   3 |   0 |          – |      – |        – | $0.20 |    $0.07 |     1.1 |
|   2 | codex  |        1 |   0 |        3 |   2 |   1 |        3.3 |    0.3 |    25.0% | $0.17 |    $0.12 |     0.9 |
|   3 | codex  |        4 |   3 |        6 |   5 |   0 |       12.7 |    6.7 |    50.0% | $0.20 |    $0.10 |     1.0 |
|   4 | codex  |        5 |   1 |        7 |   2 |   4 |        7.4 |    0.4 |     6.6% | $0.19 |    $0.11 |     1.1 |
|   5 | codex  |        3 |   3 |       10 |   5 |   4 |       12.5 |    2.5 |    22.3% | $0.21 |    $0.10 |     1.4 |
|   6 | codex  |        2 |   1 |       11 |   5 |   5 |       13.1 |    2.1 |    19.8% | $0.21 |    $0.11 |     1.8 |
|   7 | codex  |        2 |   1 |       12 |   5 |   6 |       13.8 |    1.8 |    17.9% | $0.23 |    $0.12 |     1.7 |
|   8 | codex  |        1 |   0 |       12 |   4 |   7 |       13.0 |    1.0 |    12.7% | $0.18 |    $0.13 |     1.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |        5 |        5.5 |    0.5 |    12.5% |       – |
| all sources | Chao2     |        19 |       12 |        8.0 |    1.1 |    15.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                        | where                                                                                                 | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | snapshot throws for ordinary class instances with an inherited getter                                                         | src/testing/deep.ts:42 (snapshot)                                                                     |     – |     0 | medium   |
| D2  | Deep checks miss changes to symbol and nonenumerable state                                                                    | src/testing/deep.ts:42 (snapshot), src/testing/deep.ts:79 (equal), src/testing/deep.ts:117 (sharedIn) |     – |     0 | medium   |
| D3  | Deep equality treats sparse arrays of different lengths as equal                                                              | src/testing/deep.ts:79 (equal)                                                                        |     – |     0 | medium   |
| D4  | Deep equality treats signed zeros as interchangeable                                                                          | src/testing/deep.ts:59 (equal)                                                                        |     – |     0 | low      |
| D5  | Clone check misses shared map keys                                                                                            | src/testing/deep.ts:108 (sharedIn)                                                                    |     – |     0 | medium   |
| D6  | Clone check misses backing memory shared by distinct views                                                                    | src/testing/deep.ts:117 (sharedIn)                                                                    |     – |     0 | medium   |
| D7  | Clone check approves shared mutable children behind a frozen parent                                                           | src/testing/deep.ts:105 (sharedIn)                                                                    |     – |     0 | medium   |
| D8  | Clone check misses source objects shared at different paths                                                                   | src/testing/deep.ts:102 (sharedIn)                                                                    |     – |     0 | medium   |
| D9  | Snapshots of Node Buffers share the bytes they are supposed to preserve                                                       | src/testing/deep.ts:26 (snapshot)                                                                     |     – |     0 | medium   |
| D10 | checkPatch can approve a clone that breaks aliasing inside state                                                              | src/testing/deep.ts:61 (equal)                                                                        |     – |     0 | medium   |
| D11 | Deep checks treat distinct regular expressions as equal                                                                       | src/testing/deep.ts:79 (equal)                                                                        |     – |     0 | low      |
| D12 | A no-op patch can be accused of mutating a Map or Set subclass                                                                | src/testing/deep.ts:29 (snapshot)                                                                     |     – |     0 | medium   |
| D13 | checkPatch misses changes to SharedArrayBuffer contents                                                                       | src/testing/deep.ts:28 (shellOf)                                                                      |     – |     0 | low      |
| D14 | checkPatch misses private state changes in class instances                                                                    | src/testing/deep.ts:114 (equal)                                                                       |     – |     0 | medium   |
| D15 | checkPatch misses changes to a subject's property descriptors                                                                 | src/testing/deep.ts:119 (equal)                                                                       |     – |     0 | medium   |
| D16 | checkPatch can throw when subject data comes from another browser realm                                                       | src/testing/deep.ts:13 (typedBaseOf)                                                                  |     – |     0 | low      |
| D17 | The clone comparison accepts views whose backing buffers no longer alias one another.                                         | src/testing/deep.ts:115 (equal)                                                                       |     – |     0 | medium   |
| D18 | The checker can miss mutations to a Map from another realm.                                                                   | src/testing/deep.ts:45 (shellOf)                                                                      |     – |     0 | low      |
| D19 | The clone check accepts distinct shared-buffer wrappers that reference the same memory.                                       | src/testing/deep.ts:214 (sharedIn)                                                                    |     – |     0 | medium   |
| D20 | Snapshotting views independently can break aliasing between views of the same backing buffer.                                 | src/testing/deep.ts:16 (copyView)                                                                     |     – |     0 | medium   |
| D21 | Deep checks ignore changes to ordinary own properties on typed arrays.                                                        | src/testing/deep.ts:29 (keysOf)                                                                       |     – |     0 | low      |
| D22 | Snapshot and equality ignore ordinary own properties attached to backing buffer objects.                                      | src/testing/deep.ts:28 (keysOf), src/testing/deep.ts:114 (equal)                                      |     – |     0 | low      |
| D23 | Deep comparisons overlook the contents of cross-realm Sets and buffers.                                                       | src/testing/deep.ts:35 (shellOf), src/testing/deep.ts:108 (equal)                                     |     – |     0 | low      |
| D24 | checkPatch accepts clones that lose a resizable buffer's growth capacity.                                                     | src/testing/deep.ts:160 (shellOf)                                                                     |     – |     0 | low      |
| D25 | The shared-storage probe writes a transient value into live state                                                             | src/testing/deep.ts:345 (sameStorage)                                                                 |     – |     0 | medium   |
| D26 | checkPatch misses changes to entries in a subject's weak collections                                                          | src/testing/deep.ts:153 (shellOf)                                                                     |     – |     0 | low      |
| D27 | checkPatch misses mutations to properties on a subject's callback                                                             | src/testing/deep.ts:179 (snapshot)                                                                    |     – |     0 | medium   |
| D28 | Custom clones can share mutable callable state without a diagnostic                                                           | src/testing/deep.ts:376 (sharedIn)                                                                    |     – |     0 | medium   |
| D29 | The clone check treats frozen class instances with mutable private state as safe to share                                     | src/testing/deep.ts:331 (inert)                                                                       |     – |     0 | medium   |
| D30 | viewOf throws on a temporarily out-of-bounds DataView in the subject before the patch is tested                               | src/testing/deep.ts:124 (viewOf)                                                                      |     – |     0 | low      |
| D31 | Clone checking treats length-tracking and fixed-length views as the same                                                      | src/testing/deep.ts:160 (shellOf), src/testing/deep.ts:283 (equal)                                    |     1 |     1 | medium   |
| D32 | sameStorage misses distinct wrappers of the same empty growable shared buffer                                                 | src/testing/deep.ts:415 (sameStorage)                                                                 |     1 |     1 | low      |
| D33 | Snapshot ignores inherited subject data, so mutations to it escape the mutation check                                         | src/testing/deep.ts:210 (snapshot)                                                                    |     – |     0 | low      |
| D34 | Deep checks treat boxed primitives holding different values as equal                                                          | src/testing/deep.ts:190 (shellOf), src/testing/deep.ts:267 (equal)                                    |     1 |     1 | medium   |
| D35 | The shared-storage check writes into live shared memory                                                                       | src/testing/deep.ts:345 (sameStorage)                                                                 |     1 |     1 | medium   |
| D36 | Deep equality accepts a clone that turns a resizable buffer into a fixed-length one                                           | src/testing/deep.ts:247 (equal)                                                                       |     – |     0 | low      |
| D37 | Clone check overlooks mutable function objects shared between state copies                                                    | src/testing/deep.ts:375 (sharedIn)                                                                    |     – |     0 | medium   |
| D38 | Snapshots miss mutations of data attached to function objects in the subject                                                  | src/testing/deep.ts:179 (snapshot)                                                                    |     – |     0 | low      |
| D39 | Recursive graph walk overflows the call stack on a long linked state structure                                                | src/testing/deep.ts:367 (sharedIn)                                                                    |     – |     0 | low      |
| D40 | Clone validation rejects a clone whose callback state was independently copied                                                | src/testing/deep.ts:311 (equal)                                                                       |     1 |     3 | medium   |
| D41 | Deep equality misses changes in alias topology when they are hidden behind shared subgraphs                                   | src/testing/deep.ts:323 (equal)                                                                       |     1 |     2 | medium   |
| D42 | Deep equality's view counts combine references from both compared graphs instead of counting each graph separately            | src/testing/deep.ts:363 (equal)                                                                       |     1 |     2 | medium   |
| D43 | Snapshots do not preserve data attached to callbacks, so later writes to a callback's data rewrite earlier historical samples | src/testing/deep.ts:224 (snapshot), src/testing/deep.ts:310 (equal)                                   |     3 |     2 | medium   |
| D44 | Subject mutation checks count class statics and callback methods as subject state                                             | src/testing/deep.ts:245 (snapshot), src/testing/deep.ts:389 (equal)                                   |     3 |     2 | medium   |
| D45 | Deep equality accepts a clone that replaces a shared backing buffer with an ordinary buffer                                   | src/testing/deep.ts:299 (equal)                                                                       |     3 |     1 | medium   |
| D46 | An independent worker write during the shared-storage check can make two separate shared buffers look aliased                 | src/testing/deep.ts:513 (sameStorage)                                                                 |     4 |     1 | low      |
| D47 | Clone checking accepts a copy that splits shared memory which the subject reaches through distinct shared-buffer wrappers     | src/testing/deep.ts:229 (snapshot), src/testing/deep.ts:295 (equal)                                   |     5 |     2 | medium   |
| D48 | A concurrent write and restore during the shared-storage check can hide storage that is really shared from the clone checker  | src/testing/deep.ts:589 (sameStorage)                                                                 |     5 |     2 | low      |
| D49 | Clone checking accepts a callback clone that silently drops its constructor prototype's inheritance                           | src/testing/deep.ts:515 (untouched)                                                                   |     5 |     2 | low      |
| D50 | Allocating an unrelated Node Buffer can be reported as a subject mutation                                                     | src/testing/deep.ts:375 (equal)                                                                       |     6 |     1 | medium   |
| D51 | Deep equality accepts a custom clone that replaces an array with an ordinary object, so clone validation passes               | src/testing/deep.ts:392 (equal)                                                                       |     7 |     1 | medium   |
