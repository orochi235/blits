# core.lanes.pull.copyout: saturation

Repeated blind reviews of the area `core.lanes.pull.copyout` (2 files, 133 lines) at the frozen commit
`8b5163cca3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.12. `skulkr scour report core.lanes.pull.copyout` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        1 |   1 |        1 |   1 |   0 |          – |      – |        – | $0.11 |    $0.11 |     0.6 |
|   2 | codex  |        1 |   0 |        1 |   0 |   1 |        1.0 |    0.0 |     0.0% | $0.11 |    $0.22 |     0.7 |
|   3 | codex  |        2 |   1 |        2 |   1 |   0 |        2.0 |    0.0 |     0.0% | $0.16 |    $0.19 |     0.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         9 |        6 |       11.3 |    5.3 |    36.9% |       – |
| all sources | Chao2     |         9 |        6 |        3.0 |    5.3 |    36.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                    | where                                                                                    | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Copyout writes two vector channels into the same array when their out values alias                                        | src/engine/lanes/pull/copyout.ts:23 (filled)                                             |     – |     0 | medium   |
| D2  | A replacing color with a NaN first component disappears from a laned pose                                                 | src/engine/lanes/pull/copyout.ts:52 (copier), src/engine/lanes/pull/copyout.ts:67 (loop) |     – |     0 | low      |
| D3  | Generated copyout silently skips writes to read-only output slots                                                         | src/engine/lanes/pull/written.ts:18 (written)                                            |     – |     0 | low      |
| D4  | A laned __proto__ channel writes the output object's prototype.                                                           | src/engine/lanes/pull/copyout.ts:45 (copier)                                             |     – |     0 | medium   |
| D5  | Laned ink copyout can throw when probing writes into a mutable output object                                              | src/engine/lanes/pull/copyout.ts:29 (filled)                                             |     – |     0 | low      |
| D6  | The lane copier writes into an array the output pose inherits, so it overwrites the array that several output poses share | src/engine/lanes/pull/copyout.ts:51 (copier)                                             |     – |     0 | low      |
| D7  | Laned copyout exposes an inherited value for a rest-less channel with no contribution.                                    | src/engine/lanes/pull/copyout.ts:58 (copier), src/engine/lanes/pull/copyout.ts:93 (loop) |     1 |     3 | medium   |
| D8  | Lane copyout skips an array channel's custom rest copier                                                                  | src/engine/lanes/pull/copyout.ts:38 (filled)                                             |     3 |     1 | low      |
