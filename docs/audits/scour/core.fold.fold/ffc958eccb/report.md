# core.fold.fold: saturation

Repeated blind reviews of the area `core.fold.fold` (4 files, 994 lines) at the frozen commit
`ffc958eccb`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (10.2%). The next defect should cost about $0.44. `skulkr scour report core.fold.fold` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        6 |   3 |        6 |   6 |   0 |          – |      – |        – | $0.47 |    $0.08 |     3.2 |
|   2 | codex  |        5 |   1 |        7 |   3 |   4 |        7.6 |    0.6 |     7.4% | $0.34 |    $0.12 |     2.4 |
|   3 | codex  |        6 |   3 |       11 |   6 |   3 |       15.0 |    4.0 |    22.2% | $0.36 |    $0.11 |     2.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       16 |       17.7 |    1.7 |    10.2% |       – |
| all sources | Chao2     |         6 |       16 |        3.0 |    1.7 |    10.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                 | where                                             | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------|---------------------------------------------------|------:|------:|----------|
| D1  | A kit silently drops its non-enumerable own channels                                                   | src/engine/fold/channels.ts:433 (namesOf)         |     – |     0 | low      |
| D2  | A bounded stock channel can never report rest when its neutral value is outside the bounds             | src/engine/fold/fold.ts:37 (restsAt)              |     – |     0 | medium   |
| D3  | A stock array channel can overwrite its own patch input when used as the probe output                  | src/engine/fold/fold.ts:305 (foldWith)            |     – |     0 | medium   |
| D4  | Replacement poses share nested arrays with their input deltas                                          | src/engine/fold/fold.ts:176 (apply)               |     – |     0 | medium   |
| D5  | Numeric channel bounds can change without updating compatibility checks                                | src/engine/fold/channels.ts:274 (numberChannel)   |     – |     0 | low      |
| D6  | Reusing a probe output leaves an own property for a channel that should be absent                      | src/engine/fold/fold.ts:301 (foldWith)            |     – |     0 | low      |
| D7  | Keys use the original vector interpolation after the channel's lerp is replaced                        | src/engine/fold/channels.ts:31 (lerpInto)         |     – |     0 | medium   |
| D8  | Bounded rest-less channels appear on fresh poses with no contribution                                  | src/engine/fold/fold.ts:188 (clamp)               |     – |     0 | low      |
| D9  | Folding into a custom merge result can overwrite a shared array                                        | src/engine/fold/fold.ts:98 (merged)               |     – |     0 | medium   |
| D10 | A reentrant probe can replace an outer voice's vector contribution mid-fold.                           | src/engine/fold/fold.ts:137 (apply)               |     – |     0 | medium   |
| D11 | Reused vector outputs bypass the channel's custom rest copy.                                           | src/engine/fold/fold.ts:305 (foldWith)            |     – |     0 | low      |
| D12 | Changing a vector axis channel's merge leaves the vector using stock lane arithmetic.                  | src/engine/fold/channels.ts:122 (stockFold)       |     – |     0 | low      |
| D13 | A channel that copies a class instance fails its rest check even with no active voices.                | src/engine/fold/fold.ts:39 (restsAt)              |     – |     0 | medium   |
| D14 | An angle lane loses whole-turn rest equivalence when its vector also contains a custom scalar channel. | src/engine/fold/fold.ts:41 (restsAt)              |     – |     0 | medium   |
| D15 | A nested probe can cause the outer fold to skip a later voice when that voice starts keeping state.    | src/engine/fold/fold.ts:394 (foldDetour)          |     – |     0 | medium   |
| D16 | A stock vector remains eligible for GPU interpolation after one of its axes is given a custom lerp.    | src/engine/fold/channels.ts:113 (numericOf)       |     1 |     1 | medium   |
| D17 | Fade-at-rest can discard a bounded contribution that still changes the pose.                           | src/engine/fold/fold.ts:37 (restsAt)              |     3 |     1 | medium   |
| D18 | A reused output can supply a phantom contribution from its prototype                                   | src/engine/fold/fold.ts:320 (foldWith)            |     1 |     2 | medium   |
| D19 | An existing mix keeps using stock addition after its channel merge changes                             | src/engine/fold/fold.ts:169 (apply)               |     1 |     1 | low      |
| D20 | A plain-object channel with a nested Map fails its rest check even when untouched.                     | src/engine/fold/rest-equality.ts:37 (near)        |     1 |     3 | medium   |
| D21 | Bounds are silently ignored for bigint typed arrays.                                                   | src/engine/fold/typed-bounds.ts:37 (clampIndexed) |     1 |     3 | low      |
| D22 | A throwing channel callback leaves replacement-band history out of sync with the live fold.            | src/engine/fold/fold.ts:197 (apply)               |     1 |     2 | medium   |
| D23 | A copied Date from another realm is reported as moving even when it is at rest.                        | src/engine/fold/rest-equality.ts:30 (near)        |     2 |     2 | low      |
| D24 | Copied binary values are reported as active even when their contents match the rest value.             | src/engine/fold/rest-equality.ts:37 (near)        |     3 |     1 | low      |
| D25 | An array channel can report rest after a named field changes.                                          | src/engine/fold/rest-equality.ts:24 (near)        |     3 |     1 | low      |
| D26 | The merge shortcut drops named fields from an array contribution.                                      | src/engine/fold/fold.ts:117 (merged)              |     3 |     1 | low      |
