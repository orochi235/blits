# site.src.components.ApiEntry: saturation

Repeated blind reviews of the area `site.src.components.ApiEntry` (10 files, 666 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`, `claude`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D34 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.18. `skulkr ledger report site.src.components.ApiEntry` rewrites this file from the ledger.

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
|   8 | codex  |        6 |   6 |       25 |  16 |   3 |       62.3 |   37.3 |    37.0% | $0.35 |    $0.16 |     1.9 |
|   9 | codex  |        5 |   3 |       28 |  17 |   5 |       53.7 |   25.7 |    34.4% | $0.37 |    $0.15 |     2.0 |
|  10 | codex  |        4 |   0 |       28 |  14 |   7 |       40.6 |   12.6 |    25.2% | $0.34 |    $0.16 |     1.8 |
|  11 | codex  |        8 |   3 |       31 |  14 |   8 |       42.1 |   11.1 |    21.7% | $0.38 |    $0.16 |     2.2 |
|  12 | codex  |        6 |   1 |       32 |  15 |   5 |       52.6 |   20.6 |    22.1% | $0.38 |    $0.17 |     2.1 |
|  13 | codex  |        6 |   1 |       33 |  15 |   5 |       53.8 |   20.8 |    20.3% | $0.32 |    $0.17 |     1.8 |
|  14 | codex  |        4 |   4 |       37 |  19 |   5 |       70.5 |   33.5 |    24.7% | $0.28 |    $0.16 |     2.1 |
|  15 | codex  |        3 |   2 |       39 |  20 |   6 |       70.1 |   31.1 |    24.9% | $0.23 |    $0.16 |     1.5 |
|  16 | codex  |        3 |   1 |       40 |  20 |   6 |       71.3 |   31.3 |    24.0% | $0.22 |    $0.16 |     1.7 |
|  17 | codex  |        3 |   1 |       41 |  20 |   7 |       67.9 |   26.9 |    23.1% | $0.22 |    $0.16 |     1.3 |
|  18 | codex  |        3 |   1 |       42 |  21 |   6 |       76.7 |   34.7 |    23.6% | $0.23 |    $0.16 |     1.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over           | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|----------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex          | Chao2     |         5 |        9 |       15.0 |    6.0 |    34.6% |       – |
| all sources    | Chao2     |        18 |       42 |       18.0 |  185.0 |    81.5% |       – |
| codex × claude | Chapman   |         – |       42 |      227.0 |  185.0 |        – |       0 |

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
| D20 | Scrolling to the active-export marker can push the filter and ordering controls out of view                          | site/src/components/ApiIndex.astro:130 (mark)                           |     8 |     5 |      0 | medium   |
| D21 | After search results are dismissed, they cannot be reopened without changing the query                               | site/src/components/Search.astro:53 (focus and input listeners)         |     8 |     5 |      0 | medium   |
| D22 | On a tall viewport, the reference never marks its last export as current                                             | site/src/components/ApiIndex.astro:120 (mark)                           |     8 |     3 |      0 | medium   |
| D23 | On desktop, search results can render behind demo controls                                                           | site/src/components/Rail.astro:73 (desktop rail styles)                 |     8 |     3 |      0 | medium   |
| D24 | Layer mode names link to unrelated functions                                                                         | site/src/components/Parts.astro:24 (parts renderer)                     |     8 |     1 |      0 | low      |
| D25 | On the changelog page, the version link is not marked as the current page                                            | site/src/components/Rail.astro:19 (version link)                        |     8 |     2 |      0 | low      |
| D26 | The search popup stays open when keyboard focus moves out of search into page navigation                             | site/src/components/Search.astro:96 (search keydown handler)            |     9 |     4 |      0 | medium   |
| D27 | Parameter and member tables lack row and column headers                                                              | site/src/components/Rows.astro:20 (Rows)                                |     9 |     3 |      0 | medium   |
| D28 | Site search does not announce to screen readers when a query completes                                               | site/src/components/Search.astro:6 (search results region)              |     9 |     3 |      0 | medium   |
| D29 | In development, search re-imports the missing Pagefind index on every query                                          | site/src/components/Search.astro:28 (load)                              |    11 |     1 |      0 | low      |
| D30 | Reveal compares the raw fragment without decoding it, so an encoded fragment never un-hides its filtered export      | site/src/components/ApiIndex.astro:48 (reveal)                          |    11 |     1 |      0 | low      |
| D31 | The Escape handler ignores IME composition, so Escape while composing clears the search                              | site/src/components/Search.astro:96 (search keydown handler)            |    11 |     1 |      0 | medium   |
| D32 | The site README describes an API summary control that the reference no longer renders                                | site/src/components/ApiEntry.astro:31 (ApiEntry)                        |    12 |     2 |      0 | low      |
| D33 | The rail disables its logo fallback before the canvas has drawn, leaving no logo visible in the meantime             | site/src/components/Rail.astro:59 (logo startup script)                 |    13 |     1 |      0 | low      |
| D34 | Clicking the search field again cannot retry a failed query                                                          | site/src/components/Search.astro:61 (run)                               |    14 |     5 |      0 | medium   |
| D35 | A failed result fetch discards every successful search hit                                                           | site/src/components/Search.astro:79 (run)                               |    14 |     1 |      0 | medium   |
| D36 | Clicking a search result can close the popup before the link activates                                               | site/src/components/Search.astro:110 (focusout handler)                 |    14 |     3 |      0 | medium   |
| D37 | The export filter does not announce when it finds no matches                                                         | site/src/components/ApiIndex.astro:27 (api-none)                        |    14 |     1 |      0 | low      |
| D38 | Restored reference filters can hide the destination of a fragment navigation                                         | site/src/components/ApiIndex.astro:156 (pageshow handler)               |    15 |     1 |      0 | low      |
| D39 | Reverse tabbing can focus export links underneath the sticky filter                                                  | site/src/components/ApiIndex.astro:141 (mark)                           |    15 |     2 |      0 | medium   |
| D40 | Site search indexes the reference's export navigation as page content                                                | site/src/components/ApiIndex.astro:7 (Exports navigation)               |    16 |     1 |      0 | low      |
| D41 | On mobile, the rail's footer links can overlap the search results                                                    | site/src/components/Rail.astro:154 (rail stacking styles)               |    17 |     1 |      0 | low      |
| D42 | The global slash shortcut can steal focus during speech navigation                                                   | site/src/components/ApiIndex.astro:74 (keydown listener)                |    18 |     1 |      0 | low      |
