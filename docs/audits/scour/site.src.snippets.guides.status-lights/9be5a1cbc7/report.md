# site.src.snippets.guides.status-lights: saturation

Repeated blind reviews of the area `site.src.snippets.guides.status-lights` (4 files, 156 lines) at the frozen commit
`9be5a1cbc7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.71). The next defect should cost about $1.61. `skulkr scour report site.src.snippets.guides.status-lights` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        9 |   9 |        9 |   9 |   0 |          – |      – |        – | $0.09 |    $0.01 |     1.0 |
|   2 | codex  |        9 |   2 |       11 |   3 |   8 |       11.3 |    0.3 |     2.5% | $0.18 |    $0.03 |     1.2 |
|   3 | codex  |       11 |   1 |       12 |   1 |   3 |       12.1 |    0.1 |     0.8% | $0.17 |    $0.04 |     1.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       12 |       12.1 |    0.1 |     0.8% |       – |
| all sources | Chao2     |         3 |       12 |        3.0 |    0.1 |     0.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                       | where                                                                    | first | codex | severity |
|-----|------------------------------------------------------------------------------|--------------------------------------------------------------------------|------:|------:|----------|
| D1  | The app's renderer leaves the flash shadow without a color                   | site/src/snippets/guides/status-lights/app.ts:23 (ticker after callback) |     1 |     3 | medium   |
| D2  | The app mix cannot be scrubbed in the debug panel                            | site/src/snippets/guides/status-lights/app.ts:10 (module setup)          |     1 |     3 | medium   |
| D3  | The app leaves the query subscription running after its lights are removed   | site/src/snippets/guides/status-lights/app.ts:31 (module setup)          |     1 |     3 | medium   |
| D4  | Seeking into a completed fetch can leave its busy pulse looping indefinitely | site/src/snippets/guides/status-lights/lights.ts:61 (statusLights.show)  |     1 |     2 | medium   |
| D5  | The app ignores queries configured with a custom key hash                    | site/src/snippets/guides/status-lights/app.ts:31 (module setup)          |     1 |     3 | low      |
| D6  | Unsubscribing during a fetch leaves the light pulsing                        | site/src/snippets/guides/status-lights/queries.ts:25 (watchQueries)      |     1 |     3 | medium   |
| D7  | A socket that is already open never initializes its connected light          | site/src/snippets/guides/status-lights/socket.ts:7 (module setup)        |     1 |     3 | medium   |
| D8  | A connection failure's close event overwrites the socket error color         | site/src/snippets/guides/status-lights/socket.ts:8 (close listener)      |     1 |     3 | medium   |
| D9  | Socket listeners keep targeting a light after its view is removed            | site/src/snippets/guides/status-lights/socket.ts:7 (module setup)        |     1 |     3 | medium   |
| D10 | The app leaves the ticker callback attached after its view is removed.       | site/src/snippets/guides/status-lights/app.ts:31 (watcher setup)         |     2 |     2 | medium   |
| D11 | An unchanged status restarts an in-progress color transition.                | site/src/snippets/guides/status-lights/lights.ts:46 (show)               |     2 |     2 | medium   |
| D12 | Reassigning a query's light leaves the previous light busy                   | site/src/snippets/guides/status-lights/queries.ts:27 (watchQueries)      |     3 |     1 | medium   |
