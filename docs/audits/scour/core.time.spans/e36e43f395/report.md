# core.time.spans: saturation

Repeated blind reviews of the area `core.time.spans` (2 files, 753 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.22. `skulkr scour report core.time.spans` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.27 |    $0.03 |     2.2 |
|   2 | codex  |        8 |   2 |       12 |   6 |   6 |       13.5 |    1.5 |    11.1% | $0.15 |    $0.04 |     1.6 |
|   3 | codex  |       11 |   2 |       14 |   5 |   3 |       16.8 |    2.8 |    10.8% | $0.24 |    $0.05 |     2.2 |
|   4 | codex  |        8 |   6 |       20 |  11 |   3 |       35.1 |   15.1 |    25.2% | $0.41 |    $0.05 |     3.0 |
|   5 | codex  |        9 |   3 |       23 |  10 |   7 |       28.7 |    5.7 |    16.1% | $0.47 |    $0.07 |     2.5 |
|   6 | codex  |        6 |   0 |       23 |   8 |   6 |       27.4 |    4.4 |    11.8% | $0.36 |    $0.08 |     2.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |         6 |       23 |        6.0 |    4.4 |    11.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                   | where                                     | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------------------|-------------------------------------------|------:|------:|----------|
| D1  | An unbounded speed hint can still leave a feasible span over budget                                                      | src/engine/time/fit.ts:185 (rescale)      |     1 |     4 | medium   |
| D2  | A zero start share propagates NaN from a paused predecessor                                                              | src/engine/time/fit.ts:135 (layout)       |     1 |     4 | medium   |
| D3  | An indeterminate overrun allowance makes otherwise valid fits fail                                                       | src/engine/time/fit.ts:267 (overrun)      |     1 |     3 | low      |
| D4  | A nested span can be treated as skipped when it still plays                                                              | src/engine/time/spans.ts:254 (fit)        |     1 |     4 | high     |
| D5  | Fitting a pending child erases its initial seek                                                                          | src/engine/time/spans.ts:266 (fit)        |     1 |     5 | medium   |
| D6  | Span fitting ignores already observed subject stagger                                                                    | src/engine/time/spans.ts:212 (leftOf)     |     1 |     2 | medium   |
| D7  | Repeated fits retain an unbounded stack of old clocks                                                                    | src/engine/time/spans.ts:279 (fit)        |     1 |     2 | medium   |
| D8  | A child reversed by its own handle can block all later cues in the span                                                  | src/engine/time/spans.ts:83 (ranBackOver) |     1 |     1 | high     |
| D9  | A backward-playing child can force spill even when the children fit                                                      | src/engine/time/spans.ts:243 (fit)        |     1 |     2 | medium   |
| D10 | A zero-budget nested span is never placed                                                                                | src/engine/time/spans.ts:359 (lineUp)     |     1 |     3 | medium   |
| D11 | A skipped child can stay scheduled well beyond the span budget                                                           | src/engine/time/fit.ts:129 (layout)       |     2 |     1 | medium   |
| D12 | Refitting a span silently cancels a child's handle rate write                                                            | src/engine/time/spans.ts:259 (fit)        |     2 |     1 | medium   |
| D13 | Instant spill delays a skipped child's jump behind a queued sibling.                                                     | src/engine/time/fit.ts:319 (settle)       |     3 |     1 | medium   |
| D14 | Cueing before the first sync makes fitting ignore the span's initial seek.                                               | src/engine/time/spans.ts:158 (clockOf)    |     3 |     1 | medium   |
| D15 | An instant spill can leave a required successor waiting past the budget                                                  | src/engine/time/spans.ts:214 (fit)        |     4 |     3 | medium   |
| D16 | Shed can count a reversing child as skipped and leave the budget unmet                                                   | src/engine/time/spans.ts:201 (fit)        |     4 |     2 | medium   |
| D17 | A negative initial seek makes the queue start its next child too early                                                   | src/engine/time/spans.ts:133 (elapsedIn)  |     4 |     3 | medium   |
| D18 | A chain of earliest anchors can take an extra frame per link to start                                                    | src/engine/time/spans.ts:369 (refloor)    |     4 |     2 | medium   |
| D19 | Conclude can jump children at different times                                                                            | src/engine/time/fit.ts:251 (conclude)     |     4 |     3 | medium   |
| D20 | Marking a child as ballast can stop an instant spill from jumping it                                                     | src/engine/time/fit.ts:329 (settle)       |     4 |     1 | medium   |
| D21 | A fitted nested span can move while its children's indexed marks stay where they were                                    | src/engine/time/spans.ts:270 (fit)        |     5 |     1 | medium   |
| D22 | A child whose rate is ramping toward reverse is priced as if it ran past the point where it actually exits going forward | src/engine/time/spans.ts:154 (remaining)  |     5 |     1 | medium   |
| D23 | A zero-rate cue sitting at its end makes the fit length NaN                                                              | src/engine/time/spans.ts:156 (remaining)  |     5 |     2 | medium   |
