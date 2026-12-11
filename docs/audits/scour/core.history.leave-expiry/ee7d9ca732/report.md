# core.history.leave-expiry: saturation

Repeated blind reviews of the area `core.history.leave-expiry` (4 files, 383 lines) at the frozen commit
`ee7d9ca732`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (18.9%). The next defect should cost about $0.42. `skulkr scour report core.history.leave-expiry` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.33 |    $0.08 |     2.1 |
|   2 | codex  |        4 |   1 |        5 |   2 |   3 |        5.3 |    0.3 |     6.3% | $0.37 |    $0.14 |     2.5 |
|   3 | codex  |        3 |   0 |        5 |   2 |   0 |        5.7 |    0.7 |     9.1% | $0.45 |    $0.23 |     3.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |        7 |        8.3 |    1.3 |    18.9% |       – |
| all sources | Chao2     |         6 |        7 |        3.0 |    1.3 |    18.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                              | where                                                  | first | codex | severity |
|-----|-------------------------------------------------------------------------------------|--------------------------------------------------------|------:|------:|----------|
| D1  | A live subject's send page can overwrite a previous life in the same frame.         | src/engine/history/leave-expiry.ts:29 (watchLeavings)  |     – |     0 | medium   |
| D2  | Leavings accumulate for the entire duration of a stored pause.                      | src/engine/history/leave-expiry.ts:27 (watchLeavings)  |     – |     0 | medium   |
| D3  | Historical projection recomputes the bounds of an already committed glide.          | src/engine/history/then.ts:34 (sampleThen)             |     1 |     3 | medium   |
| D4  | Retrying a failed leaving pack loses earlier lives' archived send counts.           | src/engine/history/sent-pages.ts:48 (pageSent)         |     1 |     3 | medium   |
| D5  | A held clock can age out frames while leaving their subject leavings unexpired.     | src/engine/history/leave-expiry.ts:56 (expireLeavings) |     1 |     3 | medium   |
| D6  | Paging can give one keep owner another owner's state when their call order changes. | src/engine/history/pack.ts:57 (packHeld)               |     1 |     1 | medium   |
| D7  | Packing keeps separately breaks shared state across nested keep owners.             | src/engine/history/pack.ts:70 (packHeld)               |     2 |     1 | medium   |
