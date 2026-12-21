# core.time.trim: saturation

Repeated blind reviews of the area `core.time.trim` (3 files, 875 lines) at the frozen commit
`8b5163cca3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.11. `skulkr scour report core.time.trim` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   3 |        3 |   3 |   0 |          – |      – |        – | $0.16 |    $0.05 |     1.5 |
|   2 | codex  |        4 |   3 |        6 |   5 |   1 |        8.5 |    2.5 |    51.0% | $0.29 |    $0.07 |     2.2 |
|   3 | codex  |        3 |   0 |        6 |   3 |   2 |        7.5 |    1.5 |    18.0% | $0.22 |    $0.11 |     1.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        6 |        7.5 |    1.5 |    18.0% |       – |
| all sources | Chao2     |         3 |        6 |        3.0 |    1.5 |    18.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                              | where                                      | first | codex | severity |
|-----|-------------------------------------------------------------------------------------|--------------------------------------------|------:|------:|----------|
| D1  | A coincident child clock write hides an owner's backward seek from trim             | src/engine/time/trim.ts:112 (legsOf)       |     1 |     3 | medium   |
| D2  | Joining across an omitted flat stretch can move an exact origin                     | src/engine/time/trim.ts:403 (joined)       |     1 |     1 | medium   |
| D3  | Turning a ramp restamps an old seek that is still ahead of the voice                | src/engine/time/stints.ts:277 (turned)     |     1 |     1 | medium   |
| D4  | Trimming protects the wrong pass of marks for a voice that starts backward          | src/engine/time/trim.ts:485 (zonesIn)      |     2 |     2 | medium   |
| D5  | Waking retimes clock writes from before the mix went to sleep                       | src/engine/time/stints.ts:331 (wokeStints) |     2 |     2 | medium   |
| D6  | Trimming misses an owner's turn when an ancestor runs back over a saved rate change | src/engine/time/trim.ts:205 (breaksOf)     |     2 |     1 | medium   |
