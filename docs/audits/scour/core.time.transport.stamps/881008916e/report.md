# core.time.transport.stamps: saturation

Repeated blind reviews of the area `core.time.transport.stamps` (1 file, 119 lines) at the frozen commit
`881008916e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (2.3%). The next defect should cost about $1.56. `skulkr scour report core.time.transport.stamps` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   3 |        3 |   3 |   0 |          – |      – |        – | $0.14 |    $0.05 |     1.3 |
|   2 | codex  |        6 |   3 |        6 |   3 |   3 |        6.8 |    0.8 |    11.1% | $0.20 |    $0.06 |     1.9 |
|   3 | codex  |        6 |   0 |        6 |   0 |   3 |        6.0 |    0.0 |     0.0% | $0.25 |    $0.10 |     5.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |        9 |        9.2 |    0.2 |     2.3% |       – |
| all sources | Chao2     |         6 |        9 |        3.0 |    0.2 |     2.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                | where                                                  | first | codex | severity |
|-----|---------------------------------------------------------------------------------------|--------------------------------------------------------|------:|------:|----------|
| D1  | The first retained tape call loses its frame after pruning                            | src/engine/time/transport/stamps.ts:58 (Stamps.of)     |     2 |     2 | high     |
| D2  | Calls in consecutive sync frames overwrite each other's stamp at a repeated host time | src/engine/time/transport/stamps.ts:53 (Stamps.mint)   |     – |     0 | medium   |
| D3  | Tape pruning can discard a call at the next representable host timestamp              | src/engine/time/transport/stamps.ts:8 (above)          |     – |     0 | low      |
| D4  | A fixed held step rounds away at large finite host timestamps.                        | src/engine/time/transport/stamps.ts:5 (HELD)           |     – |     0 | low      |
| D5  | A late call overwrites the replay phase of earlier calls in the same frame.           | src/engine/time/transport/stamps.ts:89 (Stamps.mint)   |     1 |     3 | medium   |
| D6  | A held jump that crosses a host-time power of two replays from the wrong origin.      | src/engine/time/transport/stamps.ts:12 (held)          |     1 |     3 | low      |
| D7  | A new branch overwrites the first call's frame metadata on a saved branch.            | src/engine/time/transport/stamps.ts:95 (Stamps.put)    |     1 |     3 | medium   |
| D8  | Pruning can give the surviving branch a discarded branch's stamp.                     | src/engine/time/transport/stamps.ts:110 (Stamps.prune) |     2 |     2 | medium   |
| D9  | Stamp metadata persists after the bounded tape evicts the corresponding entries.      | src/engine/time/transport/stamps.ts:66 (Stamps.made)   |     2 |     2 | medium   |
