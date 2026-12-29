# panel.ui.state: saturation

Repeated blind reviews of the area `panel.ui.state` (4 files, 336 lines) at the frozen commit
`fdd2de27db`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D12 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.27. `skulkr ledger report panel.ui.state` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.14 |    $0.03 |     1.5 |
|   2 | codex  |        3 |   0 |        5 |   2 |   3 |        5.3 |    0.3 |     6.3% | $0.18 |    $0.06 |     1.5 |
|   3 | codex  |        3 |   1 |        6 |   2 |   3 |        6.4 |    0.4 |     7.3% | $0.22 |    $0.09 |     1.7 |
|   4 | codex  |        4 |   1 |        7 |   2 |   3 |        7.5 |    0.5 |     6.7% | $0.19 |    $0.10 |     1.6 |
|   5 | codex  |        3 |   0 |        7 |   2 |   2 |        7.8 |    0.8 |     7.4% | $0.22 |    $0.14 |     1.8 |
|   6 | codex  |        6 |   6 |       13 |   8 |   2 |       26.3 |   13.3 |    30.3% | $0.24 |    $0.09 |     1.8 |
|   7 | codex  |        5 |   2 |       15 |   7 |   5 |       19.2 |    4.2 |    19.5% | $0.26 |    $0.10 |     1.5 |
|   8 | codex  |        5 |   1 |       16 |   7 |   3 |       23.1 |    7.1 |    18.3% | $0.28 |    $0.11 |     2.1 |
|   9 | codex  |        5 |   1 |       17 |   6 |   4 |       21.0 |    4.0 |    13.2% | $0.21 |    $0.11 |     1.4 |
|  10 | codex  |        5 |   0 |       17 |   5 |   4 |       19.8 |    2.8 |     9.6% | $0.27 |    $0.13 |     1.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       10 |       11.8 |    1.8 |     8.7% |       – |
| all sources | Chao2     |        10 |       17 |       10.0 |    2.8 |     9.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                               | where                                                         | first | codex | severity |
|-----|--------------------------------------------------------------------------------------|---------------------------------------------------------------|------:|------:|----------|
| D1  | Closing the panel after a lost cancel can leave its own pick armed                   | packages/panel/src/ui/arm.ts:56 (ask)                         |     1 |     2 | medium   |
| D2  | Closing an unrelated panel clears the pending Pick button state                      | packages/panel/src/ui/arm.ts:78 (leave)                       |     1 |     5 | medium   |
| D3  | A different viewer's arm event can undo a pending cancel in the UI                   | packages/panel/src/ui/arm.ts:105 (heard)                      |     1 |     4 | medium   |
| D4  | A pointer leaving one panel can put an older hover ahead of a newer panel hover      | packages/panel/src/ui/Side.tsx:25 (useOutline)                |     1 |     3 | low      |
| D5  | A rapid rearm loses teardown ownership with an older agent                           | packages/panel/src/ui/arm.ts:100 (heard)                      |     1 |     1 | medium   |
| D6  | Rapidly toggling circles twice can leave them on                                     | packages/panel/src/ui/Side.tsx:110 (Side)                     |     3 |     2 | low      |
| D7  | A row that stays under the pointer loses its outline when the panel changes sources  | packages/panel/src/ui/Side.tsx:31 (useOutline)                |     4 |     1 | low      |
| D8  | Clearing one hover can strand every later pointer outline                            | packages/panel/src/ui/Side.tsx:29 (useOutline)                |     6 |     4 | medium   |
| D9  | A collapse off is missing from the pick button's pending state                       | packages/panel/src/ui/arm.ts:53 (publish)                     |     6 |     1 | medium   |
| D10 | A lost collapse acknowledgment can prevent disarming on later collapses              | packages/panel/src/ui/arm.ts:59 (publish)                     |     6 |     3 | medium   |
| D11 | Leaving one panel hides its in-flight circles toggle from the other panels           | packages/panel/src/ui/arm.ts:139 (leave)                      |     6 |     3 | medium   |
| D12 | A refreshed wire can leave a stationary hover without an outline                     | packages/panel/src/ui/Side.tsx:39 (useOutline)                |     6 |     5 | medium   |
| D13 | A new wire subscriber can display the previous subject's voice weights               | packages/panel/src/ui/state.ts:54 (reduce)                    |     6 |     2 | low      |
| D14 | A newer toggle acknowledgment can bring a lost older request back to the button      | packages/panel/src/ui/arm.ts:178 (heard)                      |     7 |     4 | medium   |
| D15 | The circles control overflows its sidebar in a narrow dock                           | packages/panel/src/ui/panel.css:218 (.bp-row:has(> .bp-head)) |     7 |     1 | low      |
| D16 | A failed outline transfer can leave an outline on the replacement page after unmount | packages/panel/src/ui/Side.tsx:45 (useOutline)                |     8 |     1 | low      |
| D17 | Long subject labels can render as indistinguishable buttons                          | packages/panel/src/ui/panel.css:197 (.bp-root .bp-item)       |     9 |     2 | low      |
