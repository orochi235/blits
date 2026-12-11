# site.src.snippets.guides.status-lights: saturation

Repeated blind reviews of the area `site.src.snippets.guides.status-lights` (4 files, 156 lines) at the frozen commit
`9be5a1cbc7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.13. `skulkr scour report site.src.snippets.guides.status-lights` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        9 |   9 |        9 |   9 |   0 |          – |      – |        – | $0.09 |    $0.01 |     1.0 |
|   2 | codex  |        9 |   2 |       11 |   3 |   8 |       11.3 |    0.3 |     2.5% | $0.18 |    $0.03 |     1.2 |
|   3 | codex  |       11 |   1 |       12 |   1 |   3 |       12.1 |    0.1 |     0.8% | $0.17 |    $0.04 |     1.6 |
|   4 | codex  |        5 |   1 |       13 |   2 |   2 |       13.8 |    0.8 |     3.3% | $0.32 |    $0.06 |     1.4 |
|   5 | codex  |        7 |   5 |       18 |   7 |   2 |       27.8 |    9.8 |    14.2% | $0.33 |    $0.06 |     1.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         2 |       10 |       18.0 |    8.0 |    44.4% |       – |
| all sources | Chao2     |         5 |       18 |        5.0 |    9.8 |    14.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                        | where                                                                            | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------|------:|------:|----------|
| D1  | The app's renderer leaves the flash shadow without a color                                    | site/src/snippets/guides/status-lights/app.ts:23 (ticker after callback)         |     1 |     3 | medium   |
| D2  | The app mix cannot be scrubbed in the debug panel                                             | site/src/snippets/guides/status-lights/app.ts:10 (module setup)                  |     1 |     3 | medium   |
| D3  | The app leaves the query subscription running after its lights are removed                    | site/src/snippets/guides/status-lights/app.ts:31 (module setup)                  |     1 |     4 | medium   |
| D4  | Seeking into a completed fetch can leave its busy pulse looping indefinitely                  | site/src/snippets/guides/status-lights/lights.ts:61 (statusLights.show)          |     1 |     2 | medium   |
| D5  | The app ignores queries configured with a custom key hash                                     | site/src/snippets/guides/status-lights/app.ts:31 (module setup)                  |     1 |     3 | low      |
| D6  | Unsubscribing during a fetch leaves the light pulsing                                         | site/src/snippets/guides/status-lights/queries.ts:25 (watchQueries)              |     1 |     5 | medium   |
| D7  | A socket that is already open never initializes its connected light                           | site/src/snippets/guides/status-lights/socket.ts:7 (module setup)                |     1 |     5 | medium   |
| D8  | A connection failure's close event overwrites the socket error color                          | site/src/snippets/guides/status-lights/socket.ts:8 (close listener)              |     1 |     3 | medium   |
| D9  | Socket listeners keep targeting a light after its view is removed                             | site/src/snippets/guides/status-lights/socket.ts:7 (module setup)                |     1 |     3 | medium   |
| D10 | The app leaves the ticker callback attached after its view is removed.                        | site/src/snippets/guides/status-lights/app.ts:31 (watcher setup)                 |     2 |     3 | medium   |
| D11 | An unchanged status restarts an in-progress color transition.                                 | site/src/snippets/guides/status-lights/lights.ts:46 (show)                       |     2 |     2 | medium   |
| D12 | Reassigning a query's light leaves the previous light busy                                    | site/src/snippets/guides/status-lights/queries.ts:27 (watchQueries)              |     3 |     1 | medium   |
| D13 | Removing a query leaves its success flash showing on the light after it is reset              | site/src/snippets/guides/status-lights/queries.ts:44 (watchQueries)              |     4 |     1 | low      |
| D14 | A server error sent with a clean WebSocket close shows the light as paused instead of errored | site/src/snippets/guides/status-lights/socket.ts:10 (watchSocket close listener) |     5 |     1 | medium   |
| D15 | Releasing a query mid-fetch can recreate a light that was already dropped                     | site/src/snippets/guides/status-lights/queries.ts:16 (watchQueries release)      |     5 |     1 | medium   |
| D16 | A remounted light never shows the state of a query that has already settled                   | site/src/snippets/guides/status-lights/queries.ts:38 (watchQueries)              |     5 |     1 | medium   |
| D17 | Two distinct cache queries with the same key share one light and stop each other's busy pulse | site/src/snippets/guides/status-lights/app.ts:38 (watcher setup)                 |     5 |     1 | low      |
| D18 | Stopping the listing leaves a frozen flash on an element that gets reused                     | site/src/snippets/guides/status-lights/app.ts:43 (stop)                          |     5 |     1 | low      |
