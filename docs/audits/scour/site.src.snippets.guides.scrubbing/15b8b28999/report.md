# site.src.snippets.guides.scrubbing: saturation

Repeated blind reviews of the area `site.src.snippets.guides.scrubbing` (3 files, 101 lines) at the frozen commit
`15b8b28999`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (5.9%). The next defect should cost about $0.35. `skulkr scour report site.src.snippets.guides.scrubbing` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.11 |    $0.02 |     0.7 |
|   2 | codex  |        6 |   1 |        6 |   1 |   5 |        6.0 |    0.1 |     0.8% | $0.16 |    $0.04 |     1.1 |
|   3 | codex  |        6 |   1 |        7 |   2 |   0 |        7.7 |    0.7 |     5.9% | $0.11 |    $0.05 |     1.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        7 |        7.7 |    0.7 |     5.9% |       – |
| all sources | Chao2     |         3 |        7 |        3.0 |    0.7 |     5.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                           | where                                                                 | first | codex | severity |
|-----|------------------------------------------------------------------|-----------------------------------------------------------------------|------:|------:|----------|
| D1  | Reading ahead from the snippet's fresh mix projects at NaN       | site/src/snippets/guides/scrubbing/project.ts:14 (module scope)       |     1 |     3 | medium   |
| D2  | The scrubber can offer history that has already been discarded   | site/src/snippets/guides/scrubbing/seek.ts:24 (frame)                 |     1 |     3 | medium   |
| D3  | The scrubber accepts input before seeking is initialized         | site/src/snippets/guides/scrubbing/seek.ts:32 (input listener)        |     1 |     3 | low      |
| D4  | A default range input quantizes fractional mix times             | site/src/snippets/guides/scrubbing/seek.ts:26 (frame)                 |     1 |     3 | medium   |
| D5  | The back button throws when less than two seconds can be rewound | site/src/snippets/guides/scrubbing/transport.ts:43 (click listener)   |     1 |     3 | medium   |
| D6  | Transport cues can finish before the first displayed frame       | site/src/snippets/guides/scrubbing/transport.ts:31 (top level)        |     2 |     1 | medium   |
| D7  | The forecast example never gives the card any motion to project. | site/src/snippets/guides/scrubbing/project.ts:9 (top-level mix setup) |     3 |     1 | medium   |
