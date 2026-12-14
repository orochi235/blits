# site.src.styles.guide-three: saturation

Repeated blind reviews of the area `site.src.styles.guide-three` (2 files, 12 lines) at the frozen commit
`9130c77a81`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.00). No new defect is expected. `skulkr scour report site.src.styles.guide-three` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        0 |   0 |        0 |   0 |   0 |          – |      – |        – | $0.06 |        – |     0.5 |
|   2 | codex  |        1 |   1 |        1 |   1 |   0 |        1.0 |    0.0 |     0.0% | $0.10 |    $0.15 |     0.5 |
|   3 | codex  |        0 |   0 |        1 |   1 |   0 |        1.0 |    0.0 |     0.0% | $0.11 |    $0.27 |     0.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         9 |        1 |        1.0 |    0.0 |     0.0% |       – |
| all sources | Chao2     |         9 |        1 |        3.0 |    0.0 |     0.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                 | where                                                             | first | codex | severity |
|-----|------------------------------------------------------------------------|-------------------------------------------------------------------|------:|------:|----------|
| D1  | The Three.js demo shows a hand cursor over meshes with no click action | site/src/styles/guide-three.css:6 (.live .three-scene.three-over) |     2 |     1 | low      |
