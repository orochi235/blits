# site.src.pages: saturation

Repeated blind reviews of the area `site.src.pages` (5 files, 125 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.94). The next defect should cost about $0.22. `skulkr ledger report site.src.pages` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   3 |        3 |   3 |   0 |          – |      – |        – | $0.13 |    $0.04 |     1.1 |
|   2 | codex  |        3 |   1 |        4 |   2 |   2 |        4.5 |    0.5 |    11.1% | $0.10 |    $0.06 |     0.9 |
|   3 | codex  |        3 |   0 |        4 |   1 |   1 |        4.0 |    0.0 |     5.6% | $0.15 |    $0.09 |     1.0 |
|   4 | codex  |        3 |   1 |        5 |   2 |   1 |        5.4 |    0.4 |    15.0% | $0.35 |    $0.15 |     1.3 |
|   5 | codex  |        4 |   1 |        6 |   2 |   2 |        6.8 |    0.8 |    11.1% | $0.29 |    $0.17 |     1.8 |
|   6 | codex  |        3 |   3 |        9 |   5 |   2 |       14.2 |    5.2 |    28.7% | $0.34 |    $0.15 |     1.4 |
|   7 | codex  |        2 |   0 |        9 |   4 |   3 |       11.3 |    2.3 |    20.0% | $0.27 |    $0.18 |     1.0 |
|   8 | codex  |        1 |   0 |        9 |   4 |   3 |       11.3 |    2.3 |    20.6% | $0.27 |    $0.21 |     1.0 |
|   9 | codex  |        2 |   2 |       11 |   6 |   3 |       16.3 |    5.3 |    29.6% | $0.24 |    $0.19 |     1.4 |
|  10 | codex  |        1 |   0 |       11 |   5 |   4 |       13.8 |    2.8 |    22.3% | $0.22 |    $0.21 |     1.1 |
|  11 | codex  |        1 |   0 |       11 |   5 |   3 |       14.8 |    3.8 |    22.3% | $0.16 |    $0.23 |     0.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        2 |        2.0 |    0.0 |     0.0% |       – |
| all sources | Chao2     |        11 |       11 |       11.0 |    3.8 |    22.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                              | where                                                                                     | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | The Locus redirect drops section anchors from old bookmarks                                                                         | site/src/pages/locus.astro:9 (meta refresh, also the fallback link at line 13)            |     1 |     3 | medium   |
| D2  | The reference promises exports it omits                                                                                             | site/src/pages/reference.astro:8 (Reference page description and lede at line 13)         |     1 |     2 | low      |
| D3  | The playground renders an empty page when JavaScript is disabled                                                                    | site/src/pages/playground.astro:19 (client-only Playground island)                        |     1 |     3 | low      |
| D4  | Site search can send visitors to the not-found page.                                                                                | site/src/pages/404.astro:6 (Page layout invocation)                                       |     2 |     1 | low      |
| D5  | The Locus redirect drops the query string, so the debug-panel setting (?panel) is lost                                              | site/src/pages/locus.astro:10 (inline redirect)                                           |     4 |     2 | low      |
| D6  | The reference introduction promises live examples and API sections that some concept pages do not have                              | site/src/pages/reference.astro:13 (reference introduction)                                |     5 |     1 | low      |
| D7  | The inline Locus redirect forwards the old title anchor to a target that does not exist on the destination page                     | site/src/pages/locus.astro:10 (inline redirect)                                           |     6 |     1 | low      |
| D8  | The slashless Locus URL redirects to a path outside the deployed site base                                                          | site/src/pages/locus.astro:10 (inline redirect, also fallback targets at lines 12 and 16) |     6 |     1 | low      |
| D9  | The Playground page stays blank when its client bundle fails to load, even with JavaScript enabled                                  | site/src/pages/playground.astro:19 (Playground island and fallback)                       |     6 |     2 | medium   |
| D10 | The Playground's loading instructions can be clipped with no way to scroll to them                                                  | site/src/pages/playground.astro:37 (global page styles)                                   |     9 |     3 | medium   |
| D11 | Astro can extract the rule that hides the loading message from its noscript guard, so the rule can apply when JavaScript is enabled | site/src/pages/playground.astro:20 (Playground page template)                             |     9 |     1 | medium   |
