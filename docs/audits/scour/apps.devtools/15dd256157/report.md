# apps.devtools: saturation

Repeated blind reviews of the area `apps.devtools` (10 files, 380 lines) at the frozen commit
`15dd256157`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.29, or 40 occasions have run.
Stopped: D1 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.24. `skulkr scour report apps.devtools` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.16 |    $0.02 |     1.4 |
|   2 | codex  |        9 |   5 |       15 |  11 |   4 |       22.6 |    7.6 |    33.5% | $0.12 |    $0.02 |     1.3 |
|   3 | codex  |       11 |   2 |       17 |   8 |   5 |       21.3 |    4.3 |    16.4% | $0.17 |    $0.03 |     1.6 |
|   4 | codex  |        6 |   1 |       18 |   7 |   7 |       20.6 |    2.6 |    11.7% | $0.12 |    $0.03 |     1.2 |
|   5 | codex  |       11 |   2 |       20 |   5 |   9 |       21.1 |    1.1 |     5.6% | $0.15 |    $0.04 |     1.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       20 |       21.1 |    1.1 |     5.6% |       – |
| all sources | Chao2     |         5 |       20 |        5.0 |    1.1 |     5.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                               | where                                                        | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------|------:|------:|----------|
| D1  | Closing an old connection can dispose the replacement agent                                                                          | apps/devtools/src/pair.ts:76 (pair/attach)                   |     1 |     5 | medium   |
| D2  | An older attach can replace the live agent during a newer attach                                                                     | apps/devtools/src/pair.ts:55 (pair/attach)                   |     1 |     2 | medium   |
| D3  | A failed tab connection bypasses attachment cleanup                                                                                  | apps/devtools/src/pair.ts:82 (pair/attach)                   |     1 |     3 | medium   |
| D4  | Two viewers of the same tab share and disrupt one agent                                                                              | apps/devtools/src/relay.ts:13 (runtime onConnect)            |     1 |     5 | medium   |
| D5  | The initial attach status can arrive before React listens                                                                            | apps/devtools/src/panel.tsx:22 (App)                         |     1 |     5 | medium   |
| D6  | The panel keeps the previous page's controls after an unreachable navigation                                                         | apps/devtools/src/panel.tsx:31 (App)                         |     1 |     2 | medium   |
| D7  | The history indicator accepts values that startup ignores                                                                            | apps/devtools/src/pair.ts:62 (pair/attach)                   |     1 |     3 | low      |
| D8  | Failed agent startup can leave watch hooks in the inspected page                                                                     | apps/devtools/src/page.ts:18 (start)                         |     1 |     1 | medium   |
| D9  | Repeated clicks queue separate history reloads                                                                                       | apps/devtools/src/panel.tsx:36 (App)                         |     1 |     2 | low      |
| D10 | The docked panel clips its lower content in short DevTools panes                                                                     | apps/devtools/src/panel.css:1 (.dt-root)                     |     1 |     2 | low      |
| D11 | The panel still reports a working attachment after the tab port disconnects.                                                         | apps/devtools/src/pair.ts:84 (attach)                        |     2 |     3 | medium   |
| D12 | Navigation during attachment can leave the relay and agent in different documents.                                                   | apps/devtools/src/pair.ts:55 (attach)                        |     2 |     2 | medium   |
| D13 | A failed reload can leave a history setting change in effect for the next navigation.                                                | apps/devtools/src/pair.ts:104 (panel message handler)        |     2 |     2 | medium   |
| D14 | Reloading with history enabled leaves mixes that share a transport unable to scrub.                                                  | apps/devtools/src/start.ts:9 (document-start initialization) |     2 |     1 | medium   |
| D15 | The tab can reload even when page storage rejects the history setting write.                                                         | apps/devtools/src/worker.ts:21 (real.run)                    |     2 |     2 | medium   |
| D16 | A same-origin tab opened with an opener inherits the opener's history opt-in.                                                        | apps/devtools/src/start.ts:8 (startup script)                |     3 |     2 | low      |
| D17 | The history button can change the history setting for a different origin during navigation.                                          | apps/devtools/src/pair.ts:95 (pair history message handler)  |     3 |     1 | medium   |
| D18 | Navigation between the history setting write and the reload can cause the request to reload a different page from the one it marked. | apps/devtools/src/pair.ts:104 (pair)                         |     4 |     2 | low      |
| D19 | A nonfinite history marker can make the recorder retain unbounded history.                                                           | apps/devtools/src/start.ts:9 (document-start initialization) |     5 |     1 | low      |
| D20 | The window relay forwards malformed protocol messages that trigger uncaught exceptions.                                              | apps/devtools/src/relay.ts:14 (up)                           |     5 |     1 | low      |
