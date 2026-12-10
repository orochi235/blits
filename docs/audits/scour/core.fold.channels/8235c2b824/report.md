# core.fold.channels: saturation

Repeated blind reviews of the area `core.fold.channels` (2 files, 906 lines) at the frozen commit
`8235c2b824`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.18. `skulkr scour report core.fold.channels` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   4 |        5 |   5 |   0 |          – |      – |        – | $0.36 |    $0.07 |     3.2 |
|   2 | codex  |        4 |   1 |        7 |   4 |   3 |        8.3 |    1.3 |    16.0% | $0.40 |    $0.11 |     3.2 |
|   3 | codex  |        5 |   2 |        9 |   4 |   4 |       10.3 |    1.3 |    13.3% | $0.27 |    $0.11 |     1.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       19 |       25.0 |    6.0 |    26.0% |       – |
| all sources | Chao2     |         6 |       19 |        3.0 |    6.0 |    26.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                 | where                                           | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------|-------------------------------------------------|------:|------:|----------|
| D1  | A kit silently drops its non-enumerable own channels                                                   | src/engine/fold/channels.ts:433 (namesOf)       |     – |     0 | low      |
| D2  | A bounded stock channel can never report rest when its neutral value is outside the bounds             | src/engine/fold/fold.ts:37 (restsAt)            |     1 |     2 | medium   |
| D3  | A stock array channel can overwrite its own patch input when used as the probe output                  | src/engine/fold/fold.ts:305 (foldWith)          |     2 |     1 | medium   |
| D4  | Replacement poses share nested arrays with their input deltas                                          | src/engine/fold/fold.ts:176 (apply)             |     – |     0 | medium   |
| D5  | Numeric channel bounds can change without updating compatibility checks                                | src/engine/fold/channels.ts:274 (numberChannel) |     – |     0 | low      |
| D6  | Reusing a probe output leaves an own property for a channel that should be absent                      | src/engine/fold/fold.ts:301 (foldWith)          |     – |     0 | low      |
| D7  | Keys use the original vector interpolation after the channel's lerp is replaced                        | src/engine/fold/channels.ts:31 (lerpInto)       |     – |     0 | medium   |
| D8  | Bounded rest-less channels appear on fresh poses with no contribution                                  | src/engine/fold/fold.ts:188 (clamp)             |     – |     0 | low      |
| D9  | Folding into a custom merge result can overwrite a shared array                                        | src/engine/fold/fold.ts:98 (merged)             |     – |     0 | medium   |
| D10 | A reentrant probe can replace an outer voice's vector contribution mid-fold.                           | src/engine/fold/fold.ts:137 (apply)             |     – |     0 | medium   |
| D11 | Reused vector outputs bypass the channel's custom rest copy.                                           | src/engine/fold/fold.ts:305 (foldWith)          |     – |     0 | low      |
| D12 | Changing a vector axis channel's merge leaves the vector using stock lane arithmetic.                  | src/engine/fold/channels.ts:122 (stockFold)     |     – |     0 | low      |
| D13 | A channel that copies a class instance fails its rest check even with no active voices.                | src/engine/fold/fold.ts:39 (restsAt)            |     1 |     2 | medium   |
| D14 | An angle lane loses whole-turn rest equivalence when its vector also contains a custom scalar channel. | src/engine/fold/fold.ts:41 (restsAt)            |     1 |     2 | medium   |
| D15 | A nested probe can cause the outer fold to skip a later voice when that voice starts keeping state.    | src/engine/fold/fold.ts:394 (foldDetour)        |     1 |     1 | medium   |
| D16 | A stock vector remains eligible for GPU interpolation after one of its axes is given a custom lerp.    | src/engine/fold/channels.ts:113 (numericOf)     |     1 |     3 | medium   |
| D17 | Fade-at-rest can discard a bounded contribution that still changes the pose.                           | src/engine/fold/fold.ts:37 (restsAt)            |     2 |     2 | medium   |
| D18 | A reused output can supply a phantom contribution from its prototype                                   | src/engine/fold/fold.ts:320 (foldWith)          |     3 |     1 | low      |
| D19 | An existing mix keeps using stock addition after its channel merge changes                             | src/engine/fold/fold.ts:169 (apply)             |     3 |     1 | low      |
