# site.src.pages: saturation

Repeated blind reviews of the area `site.src.pages` (6 files, 125 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.00). The next defect should cost about $0.68. `skulkr scour report site.src.pages` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   3 |        3 |   3 |   0 |          – |      – |        – | $0.13 |    $0.04 |     1.1 |
|   2 | codex  |        3 |   1 |        4 |   2 |   2 |        4.5 |    0.5 |    11.1% | $0.10 |    $0.06 |     0.9 |
|   3 | codex  |        3 |   0 |        4 |   1 |   1 |        4.0 |    0.0 |     5.6% | $0.15 |    $0.09 |     1.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        4 |        4.0 |    0.0 |     5.6% |       – |
| all sources | Chao2     |         3 |        4 |        3.0 |    0.0 |     5.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                           | where                                                                             | first | codex | severity |
|-----|------------------------------------------------------------------|-----------------------------------------------------------------------------------|------:|------:|----------|
| D1  | The Locus redirect drops section anchors from old bookmarks      | site/src/pages/locus.astro:9 (meta refresh, also the fallback link at line 13)    |     1 |     3 | medium   |
| D2  | The reference promises exports it omits                          | site/src/pages/reference.astro:8 (Reference page description and lede at line 13) |     1 |     2 | low      |
| D3  | The playground renders an empty page when JavaScript is disabled | site/src/pages/playground.astro:19 (client-only Playground island)                |     1 |     3 | low      |
| D4  | Site search can send visitors to the not-found page.             | site/src/pages/404.astro:6 (Page layout invocation)                               |     2 |     1 | low      |
