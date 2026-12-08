# site.src.live.examples.blend-modes: saturation

Repeated blind reviews of the area `site.src.live.examples.blend-modes` (3 files, 971 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.17). The next defect should cost about $2.13. `skulkr scour report site.src.live.examples.blend-modes` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   8 |        8 |   8 |   0 |          – |      – |        – | $0.22 |    $0.03 |     1.7 |
|   2 | codex  |        9 |   2 |       10 |   3 |   7 |       10.3 |    0.3 |     3.1% | $0.27 |    $0.05 |     2.1 |
|   3 | codex  |        9 |   0 |       10 |   1 |   2 |       10.2 |    0.2 |     1.3% | $0.29 |    $0.08 |     1.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       10 |       10.2 |    0.2 |     1.3% |       – |
| all sources | Chao2     |         3 |       10 |        3.0 |    0.2 |     1.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                        | where                                                                                                                                                                   | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Changing the large blend preview leaves every previous preview running                        | site/src/live/examples/blend-modes.ts:330 (choose)                                                                                                                      |     1 |     3 | high     |
| D2  | Subtract is presented as order-independent even where the two crossings differ                | site/src/live/examples/blend-modes.ts:86 (ORDERED)                                                                                                                      |     1 |     3 | medium   |
| D3  | The blend sweep slider jumps to the left when moved to its right endpoint                     | site/src/live/examples/blend-modes.ts:352 (frame callback)                                                                                                              |     1 |     3 | low      |
| D4  | Changing the large number preview leaves every previous preview running                       | site/src/live/examples/number-rules.ts:327 (choose)                                                                                                                     |     1 |     3 | high     |
| D5  | The number sweep slider jumps to the left when moved to its right endpoint                    | site/src/live/examples/number-rules.ts:349 (frame callback)                                                                                                             |     1 |     3 | low      |
| D6  | Full white-balance correction introduces a tint when the cast is turned down                  | site/src/live/examples/white-balance.ts:167 (weigh)                                                                                                                     |     1 |     1 | medium   |
| D7  | CPU white-balance correction divides a quantized image while WebGPU divides the linear result | site/src/live/examples/white-balance.ts:229 (draw), site/src/live/examples/white-balance.ts:185 (readouts), site/src/live/examples/white-balance.ts:212 (GPU draw body) |     1 |     3 | low      |
| D8  | White-balance sliders keep future values after a panel seek                                   | site/src/live/examples/white-balance.ts:167 (weigh), site/src/live/examples/white-balance.ts:242 (frame callback)                                                       |     1 |     3 | medium   |
| D9  | Seeking to a time before a blend-mode selection clears that mode’s large preview.             | site/src/live/examples/blend-modes.ts:331 (choose)                                                                                                                      |     2 |     2 | medium   |
| D10 | Seeking to a time before a number-rule selection clears that rule’s large preview.            | site/src/live/examples/number-rules.ts:328 (choose)                                                                                                                     |     2 |     2 | medium   |
| D11 | Rapid Double hit presses silently discard flashes                                             | site/src/live/examples/hit-flash.ts:151 (choose)                                                                                                                        |     – |     0 | medium   |
| D12 | Double hit can throw before the first animation frame                                         | site/src/live/examples/hit-flash.ts:192 (hit)                                                                                                                           |     – |     0 | low      |
| D13 | Changing hit-flash modes leaves every old mix running on the transport                        | site/src/live/examples/hit-flash.ts:147 (choose)                                                                                                                        |     – |     0 | medium   |
| D14 | Auto can start partway through its first cycle.                                               | site/src/live/examples/hit-flash.ts:229 (start)                                                                                                                         |     – |     0 | medium   |
