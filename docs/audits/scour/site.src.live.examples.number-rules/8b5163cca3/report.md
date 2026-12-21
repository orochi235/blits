# site.src.live.examples.number-rules: saturation

Repeated blind reviews of the area `site.src.live.examples.number-rules` (4 files, 931 lines) at the frozen commit
`8b5163cca3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.15. `skulkr scour report site.src.live.examples.number-rules` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   1 |        1 |   1 |   0 |          – |      – |        – | $0.17 |    $0.17 |     1.3 |
|   2 | codex  |        2 |   1 |        2 |   1 |   1 |        2.0 |    0.0 |    11.1% | $0.19 |    $0.18 |     1.3 |
|   3 | codex  |        3 |   1 |        3 |   1 |   1 |        3.0 |    0.0 |     8.3% | $0.19 |    $0.18 |     1.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        13 |        8 |       13.8 |    5.8 |    39.1% |       – |
| all sources | Chao2     |        13 |        8 |        3.0 |    5.8 |    39.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                             | where                                                                                                                                                                   | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Full white-balance correction introduces a tint when the cast is turned down                                                       | site/src/live/examples/white-balance.ts:167 (weigh)                                                                                                                     |     1 |     1 | medium   |
| D2  | CPU white-balance correction divides a quantized image while WebGPU divides the linear result                                      | site/src/live/examples/white-balance.ts:229 (draw), site/src/live/examples/white-balance.ts:185 (readouts), site/src/live/examples/white-balance.ts:212 (GPU draw body) |     – |     0 | low      |
| D3  | White-balance sliders keep future values after a panel seek                                                                        | site/src/live/examples/white-balance.ts:167 (weigh), site/src/live/examples/white-balance.ts:242 (frame callback)                                                       |     – |     0 | medium   |
| D4  | Rapid loop switches fade the dots toward transparent                                                                               | site/src/live/examples/crossfade.ts:78 (switch click handler)                                                                                                           |     – |     0 | medium   |
| D5  | Stopping the crossfade demo leaves its dots and switch button mounted                                                              | site/src/live/examples/crossfade.ts:52 (demo setup)                                                                                                                     |     – |     0 | medium   |
| D6  | A debugger seek on a paused stage leaves the crossfade dots and switch label stale                                                 | site/src/live/examples/crossfade.ts:94 (demo frame)                                                                                                                     |     – |     0 | medium   |
| D7  | Changing the large number preview leaves every previous preview running                                                            | site/src/live/examples/number-rules.ts:327 (choose)                                                                                                                     |     – |     0 | high     |
| D8  | The number sweep slider jumps to the left when moved to its right endpoint                                                         | site/src/live/examples/number-rules.ts:349 (frame callback)                                                                                                             |     – |     0 | low      |
| D9  | Seeking to a time before a number-rule selection clears that rule’s large preview.                                                 | site/src/live/examples/number-rules.ts:328 (choose)                                                                                                                     |     – |     0 | medium   |
| D10 | Both pickers skip the focus-loss fade for their transport mixes                                                                    | site/src/live/examples/number-rules.ts:397 (start frame options)                                                                                                        |     – |     0 | low      |
| D11 | Rapid brand changes briefly bring back the original indigo theme                                                                   | site/src/live/examples/retheme.ts:143 (pick)                                                                                                                            |     – |     0 | medium   |
| D12 | Retheme treats constant OKLab lightness as constant text contrast                                                                  | site/src/live/examples/retheme.ts:16 (THEME comment)                                                                                                                    |     – |     0 | low      |
| D13 | Retheme promises constant chroma for colors that cannot retain it in sRGB.                                                         | site/src/live/examples/retheme.ts:15 (THEME)                                                                                                                            |     – |     0 | low      |
| D14 | Stopping the retheme demo leaves its mock and controls mounted in the root                                                         | site/src/live/examples/retheme.ts:112 (demo setup)                                                                                                                      |     – |     0 | medium   |
| D15 | Quickly re-enabling Disabled leaves the mute effect stalled                                                                        | site/src/live/examples/retheme.ts:174 (Disabled click handler)                                                                                                          |     – |     0 | low      |
| D16 | Cycle distorts its authored hue before the color reaches the dashboard                                                             | site/src/live/examples/retheme.ts:38 (cycle)                                                                                                                            |     – |     0 | low      |
| D17 | Panel seeks leave the demos visually frozen while the stage is paused                                                              | site/src/live/examples/retheme.ts:191 (demo frame)                                                                                                                      |     – |     0 | medium   |
| D18 | Turning Disabled back on quickly stalls the saturation transition                                                                  | site/src/live/examples/retheme.ts:174 (Disabled button handler)                                                                                                         |     – |     0 | low      |
| D19 | Crossfading from Cycle to a brand with a nearly opposite hue makes the mock's hue snap mid-transition instead of sweeping smoothly | site/src/live/examples/retheme.ts:18 (THEME)                                                                                                                            |     – |     0 | medium   |
| D20 | Pressing the already-selected Cycle option restarts its hue animation instead of leaving it running                                | site/src/live/examples/retheme.ts:156 (pick)                                                                                                                            |     – |     0 | low      |
| D21 | Retheme's settle-on-blur fade cuts off the recorded brand and Disabled changes ahead of a rewind                                   | site/src/live/examples/retheme.ts:211 (demo frame options)                                                                                                              |     – |     0 | medium   |
| D22 | Changing number rules while paused retains a preview mix for every click.                                                          | site/src/live/examples/number-rules.ts:337 (choose)                                                                                                                     |     1 |     3 | medium   |
| D23 | Full white-balance correction can tint the gray card at full cast strength.                                                        | site/src/live/examples/white-balance.ts:184 (readouts)                                                                                                                  |     2 |     2 | low      |
| D24 | Switching loops during focus recovery can drop the outgoing loop.                                                                  | site/src/live/examples/crossfade.ts:85 (click handler)                                                                                                                  |     3 |     1 | medium   |
