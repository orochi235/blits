# core.time.spans: saturation

Repeated blind reviews of the area `core.time.spans` (3 files, 753 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.40, or 40 occasions have run.
Stopped: D35 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.17. `skulkr ledger report core.time.spans` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.27 |    $0.03 |     2.2 |
|   2 | codex  |        8 |   2 |       12 |   6 |   6 |       13.5 |    1.5 |    11.1% | $0.15 |    $0.04 |     1.6 |
|   3 | codex  |       11 |   2 |       14 |   5 |   3 |       16.8 |    2.8 |    10.8% | $0.24 |    $0.05 |     2.2 |
|   4 | codex  |        8 |   6 |       20 |  11 |   3 |       35.1 |   15.1 |    26.6% | $0.41 |    $0.05 |     3.0 |
|   5 | codex  |        9 |   3 |       23 |  10 |   7 |       28.7 |    5.7 |    17.6% | $0.47 |    $0.07 |     2.5 |
|   6 | codex  |        6 |   0 |       23 |   8 |   6 |       27.4 |    4.4 |    13.1% | $0.36 |    $0.08 |     2.3 |
|   7 | codex  |        4 |   4 |       27 |  12 |   6 |       37.3 |   10.3 |    20.2% | $0.22 |    $0.08 |     1.2 |
|   8 | codex  |        6 |   3 |       30 |  12 |   9 |       37.0 |    7.0 |    17.3% | $0.27 |    $0.08 |     2.0 |
|   9 | codex  |        6 |   1 |       31 |  10 |  10 |       35.4 |    4.4 |    12.7% | $0.25 |    $0.09 |     1.6 |
|  10 | codex  |        3 |   0 |       31 |  10 |   9 |       36.0 |    5.0 |    12.6% | $0.24 |    $0.09 |     1.5 |
|  11 | codex  |        4 |   2 |       33 |  12 |   8 |       41.2 |    8.2 |    15.1% | $0.25 |    $0.10 |     1.5 |
|  12 | codex  |        6 |   6 |       39 |  18 |   8 |       57.6 |   18.6 |    21.9% | $0.46 |    $0.09 |     3.1 |
|  13 | codex  |        5 |   1 |       40 |  15 |  12 |       48.7 |    8.7 |    16.3% | $0.39 |    $0.10 |     2.4 |
|  14 | codex  |        6 |   4 |       44 |  19 |  10 |       60.8 |   16.8 |    20.2% | $0.44 |    $0.10 |     2.8 |
|  15 | codex  |        5 |   3 |       47 |  21 |  11 |       65.7 |   18.7 |    21.2% | $0.37 |    $0.10 |     2.5 |
|  16 | codex  |        7 |   1 |       48 |  20 |  11 |       65.0 |   17.0 |    18.8% | $0.45 |    $0.11 |     2.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       15 |       23.5 |    8.5 |    23.2% |       – |
| all sources | Chao2     |        16 |       48 |       16.0 |   17.0 |    18.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                   | where                                            | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------|------:|------:|----------|
| D1  | An unbounded speed hint can still leave a feasible span over budget                                                      | src/engine/time/fit.ts:185 (rescale)             |     1 |     3 | medium   |
| D2  | A zero start share propagates NaN from a paused predecessor                                                              | src/engine/time/fit.ts:135 (layout)              |     1 |     3 | medium   |
| D3  | An indeterminate overrun allowance makes otherwise valid fits fail                                                       | src/engine/time/fit.ts:267 (overrun)             |     1 |     3 | low      |
| D4  | A nested span can be treated as skipped when it still plays                                                              | src/engine/time/spans.ts:254 (fit)               |     1 |     3 | high     |
| D5  | Fitting a pending child erases its initial seek                                                                          | src/engine/time/spans.ts:266 (fit)               |     1 |     3 | medium   |
| D6  | Span fitting ignores already observed subject stagger                                                                    | src/engine/time/spans.ts:212 (leftOf)            |     1 |     2 | medium   |
| D7  | Repeated fits retain an unbounded stack of old clocks                                                                    | src/engine/time/spans.ts:279 (fit)               |     1 |     2 | medium   |
| D8  | A child reversed by its own handle can block all later cues in the span                                                  | src/engine/time/spans.ts:83 (ranBackOver)        |     1 |     1 | high     |
| D9  | A backward-playing child can force spill even when the children fit                                                      | src/engine/time/spans.ts:243 (fit)               |     1 |     2 | medium   |
| D10 | A zero-budget nested span is never placed                                                                                | src/engine/time/spans.ts:359 (lineUp)            |     1 |     3 | medium   |
| D11 | A skipped child can stay scheduled well beyond the span budget                                                           | src/engine/time/fit.ts:129 (layout)              |     2 |     1 | medium   |
| D12 | Refitting a span silently cancels a child's handle rate write                                                            | src/engine/time/spans.ts:259 (fit)               |     2 |     1 | medium   |
| D13 | Instant spill delays a skipped child's jump behind a queued sibling.                                                     | src/engine/time/fit.ts:319 (settle)              |     3 |     1 | medium   |
| D14 | Cueing before the first sync makes fitting ignore the span's initial seek.                                               | src/engine/time/spans.ts:158 (clockOf)           |     3 |     1 | medium   |
| D15 | An instant spill can leave a required successor waiting past the budget                                                  | src/engine/time/spans.ts:214 (fit)               |     4 |     3 | medium   |
| D16 | Shed can count a reversing child as skipped and leave the budget unmet                                                   | src/engine/time/spans.ts:201 (fit)               |     4 |     2 | medium   |
| D17 | A negative initial seek makes the queue start its next child too early                                                   | src/engine/time/spans.ts:133 (elapsedIn)         |     4 |     3 | medium   |
| D18 | A chain of earliest anchors can take an extra frame per link to start                                                    | src/engine/time/spans.ts:369 (refloor)           |     4 |     2 | medium   |
| D19 | Conclude can jump children at different times                                                                            | src/engine/time/fit.ts:251 (conclude)            |     4 |     3 | medium   |
| D20 | Marking a child as ballast can stop an instant spill from jumping it                                                     | src/engine/time/fit.ts:329 (settle)              |     4 |     1 | medium   |
| D21 | A fitted nested span can move while its children's indexed marks stay where they were                                    | src/engine/time/spans.ts:270 (fit)               |     5 |     1 | medium   |
| D22 | A child whose rate is ramping toward reverse is priced as if it ran past the point where it actually exits going forward | src/engine/time/spans.ts:154 (remaining)         |     5 |     1 | medium   |
| D23 | A zero-rate cue sitting at its end makes the fit length NaN                                                              | src/engine/time/spans.ts:156 (remaining)         |     5 |     2 | medium   |
| D24 | A default nested span advertises weak priority to its parent's fit                                                       | src/engine/time/span-plan.ts:186 (planFit)       |     7 |     4 | medium   |
| D25 | A custom fit can pass its budget check by speeding up a pinned child                                                     | src/engine/time/fit.ts:339 (settle)              |     7 |     5 | medium   |
| D26 | A queued child turned backward while waiting uses zero time in the fit                                                   | src/engine/time/span-plan.ts:67 (leftOf)         |     7 |     3 | medium   |
| D27 | A reversing ramp at elapsed zero makes its child disappear from the fit                                                  | src/engine/time/span-plan.ts:115 (lineUp)        |     7 |     3 | medium   |
| D28 | A pending child pinned to reverse can be counted as skipped and still play in full                                       | src/engine/time/span-plan.ts:176 (planFit)       |     8 |     1 | medium   |
| D29 | A finite span drops children whose earliest anchor is still waiting at the budget                                        | src/engine/time/spans.ts:309 (lapses)            |     8 |     2 | medium   |
| D30 | Conclude can leave a skipped child waiting behind a nested span                                                          | src/engine/time/fit.ts:264 (conclude)            |     8 |     2 | medium   |
| D31 | A same-frame refit forgets a subject delay it has already observed                                                       | src/engine/time/span-plan.ts:73 (forwardEnd)     |     9 |     1 | medium   |
| D32 | Unbounded speed can trigger a spill even when the children can fit                                                       | src/engine/time/fit.ts:205 (rescale)             |    11 |     1 | medium   |
| D33 | Conclude can delay a jump past the child's own earliest time                                                             | src/engine/time/fit.ts:264 (conclude)            |    11 |     1 | low      |
| D34 | Replaying several fits in one cue frame gives early fits later stagger bounds                                            | src/engine/time/span-staggers.ts:25 (staggersOf) |    12 |     4 | medium   |
| D35 | A refit discards an explicit seek on a skipped waiting child                                                             | src/engine/time/span-plan.ts:61 (initialElapsed) |    12 |     5 | medium   |
| D36 | Cue rehearsal can miss a throwing fit after a same-frame stagger probe                                                   | src/engine/time/span-staggers.ts:32 (cuedAgain)  |    12 |     3 | medium   |
| D37 | A replacement can retire a span child before a throwing fit is tried                                                     | src/engine/time/spans.ts:274 (floorsMayMove)     |    12 |     1 | medium   |
| D38 | Running children revert to cue order after starting in rank order                                                        | src/engine/time/span-plan.ts:121 (lineUp)        |    12 |     1 | medium   |
| D39 | An over-budget span can retire while reversing toward a quiet child                                                      | src/engine/time/spans.ts:330 (lapses)            |    12 |     2 | medium   |
| D40 | The budget cuts short an explicit fade on an empty span                                                                  | src/engine/time/spans.ts:321 (lapse)             |    13 |     3 | medium   |
| D41 | A nested span's trial can miss a throw caused by its parent placing it in the past                                       | src/engine/time/span-plan.ts:294 (trialOwn)      |    14 |     2 | medium   |
| D42 | An earliest anchor can start a child before its mark while the span is paused                                            | src/engine/time/span-plan.ts:131 (lineUp)        |    14 |     2 | medium   |
| D43 | An expired span can retire at Infinity after a seek and a ramp from rest                                                 | src/engine/time/spans.ts:322 (lapse)             |    14 |     1 | low      |
| D44 | A child sought out of its frozen end is omitted from the next fit                                                        | src/engine/time/span-plan.ts:117 (lineUp)        |    14 |     1 | medium   |
| D45 | A parent queue starts its next child while a nested span still waits on an anchor                                        | src/engine/time/span-plan.ts:83 (remaining)      |    15 |     1 | medium   |
| D46 | Removing a waiting child can report a child end at the current time                                                      | src/engine/time/spans.ts:187 (fit)               |    15 |     1 | low      |
| D47 | A queue starts the next child at the old end after discovering a later stagger                                           | src/engine/time/spans.ts:116 (fit)               |    15 |     1 | medium   |
| D48 | A child's known early end is ignored when deciding whether it fits the span budget                                       | src/engine/time/span-plan.ts:83 (remaining)      |    16 |     1 | medium   |
