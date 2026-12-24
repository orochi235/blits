# core.fold.step-sends: saturation

Repeated blind reviews of the area `core.fold.step-sends` (1 file, 161 lines) at the frozen commit
`93931e9d64`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.00). The next defect should cost about $0.15. `skulkr scour report core.fold.step-sends` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        1 |   1 |        1 |   1 |   0 |          – |      – |        – | $0.13 |    $0.13 |     1.1 |
|   2 | codex  |        3 |   2 |        3 |   2 |   1 |        3.3 |    0.3 |    25.0% | $0.23 |    $0.12 |     1.5 |
|   3 | codex  |        2 |   0 |        3 |   0 |   3 |        3.0 |    0.0 |     0.0% | $0.20 |    $0.18 |     1.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        3 |        3.0 |    0.0 |     0.0% |       – |
| all sources | Chao2     |         3 |        3 |        3.0 |    0.0 |     0.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                            | where                                              | first | codex | severity |
|-----|-----------------------------------------------------------------------------------|----------------------------------------------------|------:|------:|----------|
| D1  | Paused send history retains frames the transport removes from the middle of a run | src/engine/fold/step-sends.ts:122 (trimHeldFrames) |     1 |     2 | medium   |
| D2  | A pause off the sampling grid never trims its expired send frames                 | src/engine/fold/step-sends.ts:121 (trimHeldFrames) |     2 |     2 | medium   |
| D3  | A coarse sampling grid can evict send counts for frames still in history          | src/engine/fold/step-sends.ts:94 (trimSendLog)     |     2 |     2 | medium   |
