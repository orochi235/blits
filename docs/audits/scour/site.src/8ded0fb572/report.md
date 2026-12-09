# site.src: saturation

Repeated blind reviews of the area `site.src` (2 files, 144 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.36. `skulkr scour report site.src` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.09 |    $0.02 |     0.7 |
|   2 | codex  |        2 |   0 |        4 |   2 |   2 |        4.5 |    0.5 |    11.1% | $0.14 |    $0.06 |     0.7 |
|   3 | codex  |        2 |   0 |        4 |   1 |   2 |        4.2 |    0.2 |     4.2% | $0.09 |    $0.08 |     0.6 |
|   4 | codex  |        1 |   0 |        4 |   1 |   2 |        4.2 |    0.2 |     4.8% | $0.29 |    $0.15 |     1.3 |
|   5 | codex  |        1 |   1 |        5 |   2 |   2 |        5.8 |    0.8 |    13.3% | $0.27 |    $0.17 |     1.4 |
|   6 | codex  |        1 |   1 |        6 |   3 |   2 |        7.9 |    1.9 |    21.5% | $0.22 |    $0.18 |     0.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        3 |        5.0 |    2.0 |    66.7% |       – |
| all sources | Chao2     |         6 |        6 |        6.0 |    1.9 |    21.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                             | where                                        | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------|----------------------------------------------|------:|------:|----------|
| D1  | The shared layout includes the 404 page in site search                                             | site/src/layouts/Page.astro:60 (Page)        |     1 |     2 | low      |
| D2  | The shared layout emits a canonical URL for the 404 page                                           | site/src/layouts/Page.astro:29 (Page)        |     1 |     1 | low      |
| D3  | The focused skip link overlaps the rail's home link                                                | site/src/layouts/Page.astro:57 (Page)        |     1 |     2 | medium   |
| D4  | The reading order leads into a page with no Previous link                                          | site/src/nav.ts:57 (reading, via extra)      |     1 |     4 | low      |
| D5  | The 404 page served directly carries no noindex directive, so external search engines can index it | site/src/layouts/Page.astro:40 (Page layout) |     5 |     1 | low      |
| D6  | The reading-order pager, documented to follow the rail's order, leaves out the Playground page     | site/src/nav.ts:68 (reading)                 |     6 |     1 | low      |
