# apps.playground.blits.cueGroups: saturation

Repeated blind reviews of the area `apps.playground.blits.cueGroups` (3 files, 409 lines) at the frozen commit
`ee7d9ca732`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.00). No new defect is expected. `skulkr scour report apps.playground.blits.cueGroups` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   3 |        3 |   3 |   0 |          – |      – |        – | $0.35 |    $0.12 |     2.0 |
|   2 | codex  |        2 |   0 |        3 |   1 |   2 |        3.1 |    0.1 |     4.0% | $0.36 |    $0.24 |     1.9 |
|   3 | codex  |        2 |   0 |        3 |   1 |   0 |        3.0 |    0.0 |     0.0% | $0.38 |    $0.37 |     2.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |        3 |        3.0 |    0.0 |     0.0% |       – |
| all sources | Chao2     |         6 |        3 |        3.0 |    0.0 |     0.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                   | where                                                       | first | codex | severity |
|-----|------------------------------------------------------------------------------------------|-------------------------------------------------------------|------:|------:|----------|
| D1  | A nested span's parent-facing priority overwrites its own fit priority                   | apps/playground/src/blits/cueGroups.ts:199 (cueAll / ready) |     1 |     3 | medium   |
| D2  | A backward motion blend member has an end mark in the full mix but none in sibling solos | apps/playground/src/blits/cueBlend.ts:46 (silent)           |     1 |     1 | medium   |
| D3  | A blend member faded at rest can end early in every other solo                           | apps/playground/src/blits/cueBlend.ts:46 (silent)           |     1 |     3 | medium   |
