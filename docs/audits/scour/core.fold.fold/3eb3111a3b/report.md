# core.fold.fold: saturation

Repeated blind reviews of the area `core.fold.fold` (4 files, 963 lines) at the frozen commit
`3eb3111a3b`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.07. `skulkr scour report core.fold.fold` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.24 |    $0.03 |     1.9 |
|   2 | codex  |        7 |   6 |       13 |  12 |   1 |       29.5 |   16.5 |    73.5% | $0.27 |    $0.04 |     3.5 |
|   3 | codex  |        8 |   3 |       16 |  11 |   4 |       26.1 |   10.1 |    36.7% | $0.28 |    $0.05 |     3.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       16 |       26.1 |   10.1 |    36.7% |       – |
| all sources | Chao2     |         3 |       16 |        3.0 |   10.1 |    36.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                     | where                                           | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------|-------------------------------------------------|------:|------:|----------|
| D1  | A kit silently drops its non-enumerable own channels                                       | src/engine/fold/channels.ts:433 (namesOf)       |     1 |     2 | low      |
| D2  | A bounded stock channel can never report rest when its neutral value is outside the bounds | src/engine/fold/fold.ts:37 (restsAt)            |     1 |     1 | medium   |
| D3  | A stock array channel can overwrite its own patch input when used as the probe output      | src/engine/fold/fold.ts:305 (foldWith)          |     1 |     1 | medium   |
| D4  | Replacement poses share nested arrays with their input deltas                              | src/engine/fold/fold.ts:176 (apply)             |     1 |     1 | medium   |
| D5  | A copied Date inside a resting value makes atRest return false                             | src/engine/fold/rest-equality.ts:27 (near)      |     1 |     2 | medium   |
| D6  | Foreign floating-point typed arrays are clamped to integer endpoints                       | src/engine/fold/typed-bounds.ts:27 (fitting)    |     1 |     3 | low      |
| D7  | Numeric channel bounds can change without updating compatibility checks                    | src/engine/fold/channels.ts:274 (numberChannel) |     1 |     1 | low      |
| D8  | Reusing a probe output leaves an own property for a channel that should be absent          | src/engine/fold/fold.ts:301 (foldWith)          |     2 |     1 | low      |
| D9  | Rest comparison ignores symbol-keyed fields of plain values                                | src/engine/fold/rest-equality.ts:28 (near)      |     2 |     1 | low      |
| D10 | Keys use the original vector interpolation after the channel's lerp is replaced            | src/engine/fold/channels.ts:31 (lerpInto)       |     2 |     2 | medium   |
| D11 | Bounded rest-less channels appear on fresh poses with no contribution                      | src/engine/fold/fold.ts:188 (clamp)             |     2 |     2 | low      |
| D12 | Folding into a custom merge result can overwrite a shared array                            | src/engine/fold/fold.ts:98 (merged)             |     2 |     1 | medium   |
| D13 | Rest comparison treats distinct iframe DataViews as empty arrays                           | src/engine/fold/rest-equality.ts:5 (indexed)    |     2 |     1 | low      |
| D14 | A reentrant probe can replace an outer voice's vector contribution mid-fold.               | src/engine/fold/fold.ts:137 (apply)             |     3 |     1 | medium   |
| D15 | Reused vector outputs bypass the channel's custom rest copy.                               | src/engine/fold/fold.ts:305 (foldWith)          |     3 |     1 | low      |
| D16 | Changing a vector axis channel's merge leaves the vector using stock lane arithmetic.      | src/engine/fold/channels.ts:122 (stockFold)     |     3 |     1 | low      |
