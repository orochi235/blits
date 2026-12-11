# site.src.components.ApiEntry: saturation

Repeated blind reviews of the area `site.src.components.ApiEntry` (10 files, 666 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`, `claude`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.14. `skulkr scour report site.src.components.ApiEntry` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.12 |    $0.02 |     0.9 |
|   2 | codex  |        8 |   2 |        9 |   3 |   6 |        9.4 |    0.4 |     4.0% | $0.16 |    $0.03 |     1.5 |
|   3 | codex  |       11 |   5 |       14 |   7 |   2 |       22.2 |    8.2 |    20.9% | $0.15 |    $0.03 |     1.4 |
|   4 | claude |        3 |   3 |       17 |  10 |   2 |       35.8 |   18.8 |    30.4% | $0.82 |    $0.07 |     1.8 |
|   5 | claude |        2 |   1 |       18 |  10 |   3 |       31.3 |   13.3 |    28.1% | $0.62 |    $0.10 |     1.7 |
|   6 | claude |        2 |   0 |       18 |   9 |   3 |       29.3 |   11.3 |    24.1% | $0.97 |    $0.16 |     2.5 |
|   7 | claude |        2 |   1 |       19 |  10 |   3 |       33.3 |   14.3 |    26.0% | $0.68 |    $0.19 |     2.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over           | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|----------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| claude         | Chao2     |         4 |        5 |        6.1 |    1.1 |    27.3% |       – |
| all sources    | Chao2     |         7 |       19 |        7.0 |   70.0 |    78.7% |       – |
| codex × claude | Chapman   |         – |       19 |       89.0 |   70.0 |        – |       0 |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                               | where                                                                   | first | codex | claude | severity |
|-----|----------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------|------:|------:|-------:|----------|
| D1  | The reference filter can hide the destination of a visible API link                                                  | site/src/components/ApiIndex.astro:35 (apply)                           |     1 |     3 |      0 | medium   |
| D2  | The active export marker can stay on a filtered-out entry                                                            | site/src/components/ApiIndex.astro:100 (mark)                           |     1 |     3 |      0 | low      |
| D3  | Search results can return after the user clears or dismisses them                                                    | site/src/components/Search.astro:47 (input handler)                     |     1 |     3 |      0 | medium   |
| D4  | Search leaves stale results visible if fetching a result fails                                                       | site/src/components/Search.astro:45 (input handler)                     |     1 |     3 |      0 | medium   |
| D5  | The search panel covers the search input on phones                                                                   | site/src/components/Search.astro:131 (mobile .results rule)             |     1 |     3 |      0 | medium   |
| D6  | A temporary failure loading Pagefind disables search until reload                                                    | site/src/components/Search.astro:25 (load)                              |     1 |     2 |      0 | medium   |
| D7  | The mobile rail hides sibling guide and example links                                                                | site/src/components/Rail.astro:261 (mobile .sub rule)                   |     1 |     1 |      0 | low      |
| D8  | Fenced examples with common language tags render the tag as part of the code.                                        | site/src/components/Doc.astro:13 (code)                                 |     2 |     2 |      0 | low      |
| D9  | The OffLane reason list renders as a single paragraph.                                                               | site/src/components/Doc.astro:18 (Doc)                                  |     2 |     1 |      0 | low      |
| D10 | The reference filter shortcut intercepts modified slash keys.                                                        | site/src/components/ApiIndex.astro:47 (keydown handler)                 |     3 |     1 |      0 | low      |
| D11 | An explicit documentation link can point back to its own entry.                                                      | site/src/components/Parts.astro:16 (parts rendering)                    |     3 |     1 |      0 | low      |
| D12 | Escape cannot dismiss search results when a result link has focus.                                                   | site/src/components/Search.astro:56 (keydown handler)                   |     3 |     1 |      0 | low      |
| D13 | Parameter fields with the same name produce duplicate reference anchors.                                             | site/src/components/Rows.astro:15 (anchor)                              |     3 |     1 |      0 | low      |
| D14 | The navigation rail does not mark the home link as current.                                                          | site/src/components/Rail.astro:13 (rail markup)                         |     3 |     1 |      0 | low      |
| D15 | The `/` filter shortcut never fires on keyboard layouts where typing `/` needs Shift                                 | site/src/components/ApiIndex.astro:60 (keydown listener)                |     4 |     0 |      2 | medium   |
| D16 | A filter value the browser restores into the input is shown but never applied to the list                            | site/src/components/ApiIndex.astro:135 (script tail)                    |     4 |     0 |      4 | low      |
| D17 | Search result titles are inserted into innerHTML without escaping                                                    | site/src/components/Search.astro:79 (input listener)                    |     4 |     0 |      1 | low      |
| D18 | Filtering the reference leaves a word section's heading visible when one of its hidden entries has a bulleted doc    | site/src/components/ApiIndex.astro:39 (apply)                           |     5 |     0 |      1 | medium   |
| D19 | The reference index shows empty "Time" and "Role" word groups on load, which disappear once the filter or order runs | site/src/components/ApiIndex.astro:13 (word groups markup), :37 (apply) |     7 |     0 |      1 | medium   |
