# core.time.spans: saturation

Repeated blind reviews of the area `core.time.spans` (2 files, 753 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (10.8%). The next defect should cost about $0.19. `skulkr scour report core.time.spans` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.27 |    $0.03 |     2.2 |
|   2 | codex  |        8 |   2 |       12 |   6 |   6 |       13.5 |    1.5 |    11.1% | $0.15 |    $0.04 |     1.6 |
|   3 | codex  |       11 |   2 |       14 |   5 |   3 |       16.8 |    2.8 |    10.8% | $0.24 |    $0.05 |     2.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       14 |       16.8 |    2.8 |    10.8% |       – |
| all sources | Chao2     |         3 |       14 |        3.0 |    2.8 |    10.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                     | where                                     | first | codex | severity |
|-----|----------------------------------------------------------------------------|-------------------------------------------|------:|------:|----------|
| D1  | An unbounded speed hint can still leave a feasible span over budget        | src/engine/time/fit.ts:185 (rescale)      |     1 |     3 | medium   |
| D2  | A zero start share propagates NaN from a paused predecessor                | src/engine/time/fit.ts:135 (layout)       |     1 |     3 | medium   |
| D3  | An indeterminate overrun allowance makes otherwise valid fits fail         | src/engine/time/fit.ts:267 (overrun)      |     1 |     3 | low      |
| D4  | A nested span can be treated as skipped when it still plays                | src/engine/time/spans.ts:254 (fit)        |     1 |     3 | high     |
| D5  | Fitting a pending child erases its initial seek                            | src/engine/time/spans.ts:266 (fit)        |     1 |     3 | medium   |
| D6  | Span fitting ignores already observed subject stagger                      | src/engine/time/spans.ts:212 (leftOf)     |     1 |     2 | medium   |
| D7  | Repeated fits retain an unbounded stack of old clocks                      | src/engine/time/spans.ts:279 (fit)        |     1 |     2 | medium   |
| D8  | A child reversed by its own handle can block all later cues in the span    | src/engine/time/spans.ts:83 (ranBackOver) |     1 |     1 | high     |
| D9  | A backward-playing child can force spill even when the children fit        | src/engine/time/spans.ts:243 (fit)        |     1 |     2 | medium   |
| D10 | A zero-budget nested span is never placed                                  | src/engine/time/spans.ts:359 (lineUp)     |     1 |     3 | medium   |
| D11 | A skipped child can stay scheduled well beyond the span budget             | src/engine/time/fit.ts:129 (layout)       |     2 |     1 | medium   |
| D12 | Refitting a span silently cancels a child's handle rate write              | src/engine/time/spans.ts:259 (fit)        |     2 |     1 | medium   |
| D13 | Instant spill delays a skipped child's jump behind a queued sibling.       | src/engine/time/fit.ts:319 (settle)       |     3 |     1 | medium   |
| D14 | Cueing before the first sync makes fitting ignore the span's initial seek. | src/engine/time/spans.ts:158 (clockOf)    |     3 |     1 | medium   |
