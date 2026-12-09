# core.trace: saturation

Repeated blind reviews of the area `core.trace` (3 files, 603 lines) at the frozen commit
`9be5a1cbc7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (15.2%). The next defect should cost about $0.20. `skulkr scour report core.trace` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       13 |  13 |       13 |  13 |   0 |          – |      – |        – | $0.36 |    $0.03 |     2.6 |
|   2 | codex  |       10 |   2 |       15 |   7 |   8 |       16.5 |    1.5 |     9.3% | $0.34 |    $0.05 |     2.4 |
|   3 | codex  |       10 |   0 |       15 |   4 |   4 |       16.3 |    1.3 |     6.1% | $0.20 |    $0.06 |     1.7 |
|   4 | codex  |        8 |   7 |       22 |  11 |   3 |       37.1 |   15.1 |    22.7% | $0.50 |    $0.06 |     2.7 |
|   5 | codex  |        7 |   2 |       24 |   9 |   7 |       28.6 |    4.6 |    13.5% | $0.44 |    $0.08 |     2.6 |
|   6 | codex  |        7 |   2 |       26 |  10 |   5 |       34.3 |    8.3 |    15.2% | $0.48 |    $0.09 |     3.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       12 |       18.0 |    6.0 |    20.5% |       – |
| all sources | Chao2     |         6 |       26 |        6.0 |    8.3 |    15.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                            | where                                        | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------|----------------------------------------------|------:|------:|----------|
| D1  | An exact trace can start with a value the mix does not show                                       | src/engine/trace/trace.ts:113 (traceMix)     |     1 |     1 | medium   |
| D2  | A window two floating-point steps wide can return exact NaNs for a constant                       | src/engine/trace/trace.ts:115 (traceMix)     |     1 |     3 | low      |
| D3  | A stepped key bypasses the breakpoint budget                                                      | src/engine/trace/trace-plan.ts:165 (shapeOf) |     1 |     3 | medium   |
| D4  | A voice remap can make a supposedly exact straight run curved                                     | src/engine/trace/trace-plan.ts:65 (shapeOf)  |     1 |     3 | medium   |
| D5  | A localized easing can disappear between the bend probes                                          | src/engine/trace/trace-fit.ts:44 (bowsOver)  |     1 |     3 | medium   |
| D6  | A large constant offset makes a visible bend count as flat                                        | src/engine/trace/trace-fit.ts:97 (fitBent)   |     1 |     2 | medium   |
| D7  | Large loop pass numbers can hang trace planning                                                   | src/engine/trace/trace-plan.ts:150 (shapeOf) |     1 |     3 | low      |
| D8  | Trace planning can use a different stagger answer from its projections                            | src/engine/trace/trace-plan.ts:90 (shapeOf)  |     1 |     1 | medium   |
| D9  | A large channel offset erases smaller real jumps                                                  | src/engine/trace/trace.ts:102 (traceMix)     |     1 |     3 | medium   |
| D10 | A small requested grid loses samples near the window endpoints                                    | src/engine/trace/trace.ts:132 (traceMix)     |     1 |     3 | low      |
| D11 | Reversing a beginless loop to run forward hides its negative-pass boundaries                      | src/engine/trace/trace-plan.ts:145 (shapeOf) |     1 |     1 | medium   |
| D12 | A retained trace caches every subject it ever reads                                               | src/engine/trace/trace.ts:40 (traceMix)      |     1 |     5 | medium   |
| D13 | A returned bend changes when the voice's rate is edited                                           | src/engine/trace/trace-plan.ts:99 (shapeOf)  |     1 |     1 | medium   |
| D14 | An exact trace misses a jump at the window's final time.                                          | src/engine/trace/trace.ts:120 (traceMix)     |     2 |     2 | medium   |
| D15 | A one-point trace reports a direct value as inexact.                                              | src/engine/trace/trace.ts:92 (traceMix)      |     2 |     2 | low      |
| D16 | A sampled stretch earlier in the run hides a jump at the window's end time                        | src/engine/trace/trace.ts:157 (traceMix)     |     4 |     3 | medium   |
| D17 | The run loses the value exactly at a shared breakpoint when both sides approach a different value | src/engine/trace/trace.ts:116 (traceMix)     |     4 |     2 | medium   |
| D18 | Distinct custom easings are treated as the same bend and silently dropped                         | src/engine/trace/trace-fit.ts:56 (bowsOver)  |     4 |     3 | medium   |
| D19 | Planning rechecks a target predicate whose answer the voice already kept                          | src/engine/trace/trace-plan.ts:31 (planOf)   |     4 |     1 | medium   |
| D20 | Fade easing breakpoints disappear from a run marked exact                                         | src/engine/trace/trace-plan.ts:137 (shapeOf) |     4 |     2 | medium   |
| D21 | With epoch-based clocks, real loop resets are mistaken for endpoint rounding                      | src/engine/trace/trace-plan.ts:86 (shapeOf)  |     4 |     3 | medium   |
| D22 | A historical trace reserves stagger for a voice that did not exist in its window                  | src/engine/trace/trace.ts:75 (traceMix)      |     4 |     1 | medium   |
| D23 | An exact trace reports the wrong value at an interior descending square-wave jump                 | src/engine/trace/trace.ts:135 (traceMix)     |     5 |     1 | medium   |
| D24 | A retained trace grows its projection cache without bound, one entry per distinct stagger time    | src/engine/trace/trace.ts:36 (traceMix)      |     5 |     1 | medium   |
| D25 | On an epoch clock, sampled spans can read the wrong side of a loop reset                          | src/engine/trace/trace.ts:147 (traceMix)     |     6 |     1 | medium   |
| D26 | A fitted fade can show a negative weight where the mix clamps it to zero                          | src/engine/trace/trace-plan.ts:241 (shapeOf) |     6 |     1 | medium   |
