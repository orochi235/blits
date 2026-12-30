# core.time.transport.ticker: saturation

Repeated blind reviews of the area `core.time.transport.ticker` (1 file, 332 lines) at the frozen commit
`ea8ecdf6b0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.69). The next defect should cost about $0.26. `skulkr ledger report core.time.transport.ticker` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        6 |   4 |        6 |   6 |   0 |          – |      – |        – | $0.27 |    $0.04 |     2.1 |
|   2 | codex  |        3 |   0 |        7 |   5 |   2 |       10.1 |    3.1 |    30.9% | $0.15 |    $0.06 |     1.1 |
|   3 | codex  |        3 |   0 |        7 |   4 |   1 |        9.0 |    2.0 |    26.7% | $0.18 |    $0.09 |     1.3 |
|   4 | codex  |        5 |   1 |        8 |   4 |   1 |       10.3 |    2.3 |    20.2% | $0.22 |    $0.10 |     1.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         8 |        9 |       12.5 |    3.5 |    13.5% |       – |
| all sources | Chao2     |         8 |        9 |        4.0 |    3.5 |    13.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                              | where                                                                                                       | first | codex | severity |
|-----|-------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Closing a ticker during wake registration leaves a listener attached                | src/engine/time/transport/ticker.ts:230 (ticker.add)                                                        |     – |     0 | low      |
| D2  | A fresh ticker calls after on a hold-only frame                                     | src/engine/time/transport/ticker.ts:111 (ticker)                                                            |     – |     0 | low      |
| D3  | An exception while checking inert stops all ticker frames                           | src/engine/time/transport/ticker.ts:198 (ticker.frame)                                                      |     – |     0 | medium   |
| D4  | A gridded ticker can draw before the grid crossing                                  | src/engine/time/transport/ticker.ts:153 (ticker.frame)                                                      |     – |     0 | medium   |
| D5  | A backward clock reset can strand a gridded ticker at the old boundary              | src/engine/time/transport/ticker.ts:153 (ticker.frame)                                                      |     – |     0 | medium   |
| D6  | A mix removed during a later scheduling callback can keep the ticker running        | src/engine/time/transport/ticker.ts:206 (frame)                                                             |     – |     0 | low      |
| D7  | The frame cap can suppress the first sync after the clock goes backward             | src/engine/time/transport/ticker.ts:184 (frame)                                                             |     1 |     4 | medium   |
| D8  | A mix that removes itself during its last sync can lose that frame's after callback | src/engine/time/transport/ticker.ts:208 (frame)                                                             |     2 |     1 | medium   |
| D9  | Closing a ticker can invoke a wake unsubscribe twice                                | src/engine/time/transport/ticker.ts:273 (ticker)                                                            |     1 |     4 | medium   |
| D10 | A ticker can call a mix's next after its inert getter closes the ticker             | src/engine/time/transport/ticker.ts:26 (dueOf)                                                              |     – |     0 | low      |
| D11 | A removed mix can restart a stopped ticker through an in-flight wake                | src/engine/time/transport/ticker.ts:262 (ticker.add)                                                        |     1 |     3 | medium   |
| D12 | Adding a mix on a shared transport produces repeated asynchronous sync errors       | src/engine/time/transport/ticker.ts:203 (frame)                                                             |     1 |     1 | medium   |
| D13 | A failed frame request can leave an add or hold with no way to release it           | src/engine/time/transport/ticker.ts:270 (ticker.add), src/engine/time/transport/ticker.ts:300 (ticker.hold) |     1 |     2 | low      |
| D14 | Removing a sleeping mix can leave its wake subscription attached                    | src/engine/time/transport/ticker.ts:282 (remove returned by ticker.add)                                     |     1 |     1 | low      |
| D15 | A ticker with injected frame timestamps exposes a different clock through now()     | src/engine/time/transport/ticker.ts:85 (ticker)                                                             |     4 |     1 | low      |
