# site.src.live.guides.status-lights: saturation

Repeated blind reviews of the area `site.src.live.guides.status-lights` (1 file, 158 lines) at the frozen commit
`4cd37029b5`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.29. `skulkr scour report site.src.live.guides.status-lights` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.10 |    $0.01 |     1.0 |
|   2 | codex  |        4 |   0 |        7 |   3 |   4 |        7.6 |    0.6 |     7.4% | $0.17 |    $0.04 |     2.6 |
|   3 | codex  |        3 |   0 |        7 |   3 |   1 |        8.0 |    1.0 |    16.1% | $0.16 |    $0.06 |     1.4 |
|   4 | codex  |        3 |   1 |        8 |   3 |   2 |        9.7 |    1.7 |    12.2% | $0.29 |    $0.09 |     1.1 |
|   5 | codex  |        5 |   1 |        9 |   3 |   1 |       10.2 |    1.2 |    11.7% | $0.30 |    $0.11 |     6.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         2 |        5 |        5.3 |    0.3 |     6.3% |       – |
| all sources | Chao2     |         5 |        9 |        5.0 |    1.2 |    11.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                    | where                                                                            | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Seeking past a pending reply leaves the query fetching indefinitely                                                       | site/src/live/guides/status-lights.ts:72 (fetchIt)                               |     1 |     3 | medium   |
| D2  | Branching after a rewind can discard the only reply to a live request                                                     | site/src/live/guides/status-lights.ts:75 (fetchIt)                               |     1 |     3 | medium   |
| D3  | Rewinding the lights leaves the row text showing a later query state                                                      | site/src/live/guides/status-lights.ts:113 (query cache subscriber in demo setup) |     1 |     5 | medium   |
| D4  | The Offline button changes connectivity for unrelated query clients                                                       | site/src/live/guides/status-lights.ts:131 (Offline click handler in demo setup)  |     1 |     3 | medium   |
| D5  | Teardown overwrites connectivity changes made after the demo's last toggle                                                | site/src/live/guides/status-lights.ts:135 (client teardown in demo setup)        |     1 |     1 | low      |
| D6  | The guide keeps redrawing after all lights have settled                                                                   | site/src/live/guides/status-lights.ts:154 (frame registration in demo setup)     |     1 |     3 | low      |
| D7  | The query's Fetch buttons have indistinguishable accessible names                                                         | site/src/live/guides/status-lights.ts:97 (query row setup)                       |     1 |     1 | low      |
| D8  | Losing focus after a backward seek settles the demo, which branches off the recorded tape and discards the playback ahead | site/src/live/guides/status-lights.ts:182 (demo setup)                           |     4 |     2 | medium   |
| D9  | Discarding a reply from the tape fabricates a server result instead of leaving the request unanswered                     | site/src/live/guides/status-lights.ts:68 (settleReplies)                         |     5 |     1 | medium   |
