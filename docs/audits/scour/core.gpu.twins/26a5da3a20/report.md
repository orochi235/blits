# core.gpu.twins: saturation

Repeated blind reviews of the area `core.gpu.twins` (7 files, 983 lines) at the frozen commit
`26a5da3a20`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.42, or 40 occasions have run.
Stopped: D23 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.24. `skulkr ledger report core.gpu.twins` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.41 |    $0.10 |     2.4 |
|   2 | codex  |        5 |   1 |        5 |   1 |   4 |        5.1 |    0.1 |     1.2% | $0.55 |    $0.19 |     3.6 |
|   3 | codex  |        5 |   3 |        8 |   4 |   2 |       10.7 |    2.7 |    19.0% | $0.41 |    $0.17 |     2.7 |
|   4 | codex  |        6 |   2 |       10 |   5 |   2 |       14.7 |    4.7 |    19.7% | $0.49 |    $0.19 |     2.9 |
|   5 | codex  |        6 |   1 |       11 |   5 |   2 |       16.0 |    5.0 |    16.0% | $0.51 |    $0.22 |     3.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        13 |       11 |       16.8 |    5.8 |    18.0% |       – |
| all sources | Chao2     |        13 |       11 |        5.0 |    5.8 |    18.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                             | where                                             | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------------|---------------------------------------------------|------:|------:|----------|
| D1  | Re-registering subjects makes an old fold count as a meeting for new or dropped subjects                           | src/gpu/met.ts:60 (Met.clear)                     |     – |     0 | medium   |
| D2  | A fully faded-out subject still has a motion clock from its old GPU fold                                           | src/gpu/met.ts:32 (Met constructor)               |     – |     0 | medium   |
| D3  | A subject's positive weight can keep a motion change pending on the GPU.                                           | src/gpu/unread.ts:38 (unreadOf)                   |     – |     0 | low      |
| D4  | Seeking backward can retain GPU-only subject meetings and drops from the future.                                   | src/gpu/met.ts:33 (Met constructor unheld hook)   |     – |     0 | medium   |
| D5  | Motion changes can commit at a weight that the GPU rounds to zero                                                  | src/gpu/unread.ts:38 (unreadOf)                   |     – |     0 | low      |
| D6  | A seek landing between two folds erases the earlier GPU meeting                                                    | src/gpu/met.ts:64 (Met constructor seek listener) |     – |     0 | medium   |
| D7  | A seek landing between two drops brings back a subject the earlier drop released                                   | src/gpu/met.ts:61 (Met constructor seek listener) |     – |     0 | medium   |
| D8  | Paged histories retain a meeting in memory for every fold.                                                         | src/gpu/met.ts:119 (Met.mark)                     |     – |     0 | medium   |
| D9  | An existing CPU record misses later GPU samples when a channel falls back.                                         | src/gpu/met.ts:73 (Met.sample hook)               |     – |     0 | medium   |
| D10 | Closing the GPU side leaves meeting histories attached to live voices.                                             | src/gpu/met.ts:141 (Met.close)                    |     – |     0 | low      |
| D11 | A voice's first warning suppresses later warnings about different CPU fallback reasons.                            | src/gpu/reasons.ts:38 (Reasons.note)              |     – |     0 | low      |
| D12 | GPU reasons list channels that the GPU is still folding                                                            | src/gpu/reasons.ts:30 (Reasons.note)              |     – |     0 | medium   |
| D13 | Small subject lists leave most subjects out of the twin check                                                      | src/gpu/twins.ts:28 (sample)                      |     – |     0 | medium   |
| D14 | The twin check misses non-finite disagreements                                                                     | src/gpu/twins.ts:53 (compare)                     |     – |     0 | medium   |
| D15 | Twin checks conflate discrepancies from different runners                                                          | src/gpu/twins.ts:41 (compare)                     |     – |     0 | medium   |
| D16 | A refused twin map permanently consumes the runner's check                                                         | src/gpu/twins.ts:87 (Twins.after)                 |     – |     0 | low      |
| D17 | Development twin sampling runs unrelated CPU patch side effects.                                                   | src/gpu/twins.ts:35 (sample)                      |     – |     0 | medium   |
| D18 | Twin checks leave their staging buffers alive after close                                                          | src/gpu/twins.ts:78 (compare)                     |     – |     0 | medium   |
| D19 | The twin check keeps a key for every shader it has ever checked, so its memory grows without bound                 | src/gpu/twins.ts:128 (Twins.after)                |     – |     0 | low      |
| D20 | A runner's twin check can run and pass before the runner has contributed any values, so it is never really checked | src/gpu/twins.ts:126 (Twins.after)                |     – |     0 | medium   |
| D21 | The twin check falsely warns when f32 timing crosses a supported discontinuity.                                    | src/gpu/twins.ts:60 (differs)                     |     – |     0 | low      |
| D22 | Once one output of a runner has been twin-checked, later checks of that runner's other outputs are skipped         | src/gpu/twins.ts:173 (Twins.after)                |     – |     0 | low      |
| D23 | The linear easing eligibility check misses steep ramps between distinct f32 inputs                                 | src/gpu/strays.ts:77 (pointsStray)                |     1 |     5 | medium   |
| D24 | A long-lived runner retains twin checks for every transient runner it overlaps                                     | src/gpu/twins.ts:242 (checkOf)                    |     1 |     5 | medium   |
| D25 | A paged GPU mix keeps every drop and refold of a registered subject in memory                                      | src/gpu/met.ts:90 (Met drop hook)                 |     1 |     3 | medium   |
| D26 | Nearly equal angle role weights can flip the folded value across the half-turn cut                                 | src/gpu/facing.ts:41 (anglesPart)                 |     1 |     4 | medium   |
| D27 | Staggered fade-ins can hide the heavier member of an opposite-angle role                                           | src/gpu/facing.ts:66 (misordered)                 |     2 |     2 | medium   |
| D28 | A piecewise-linear keyframe easing can jump early on the GPU                                                       | src/gpu/strays.ts:81 (pointsStray)                |     3 |     1 | medium   |
| D29 | The angle role guard misses half-turn ties created during keyframe interpolation                                   | src/gpu/facing.ts:113 (facingOf)                  |     3 |     1 | medium   |
| D30 | One matching shader parameter set suppresses checks of later parameter sets                                        | src/gpu/twins.ts:156 (judge)                      |     3 |     2 | medium   |
| D31 | A same-frame refold can erase earlier paged GPU meetings                                                           | src/gpu/met.ts:20 (keep)                          |     4 |     1 | medium   |
| D32 | Twin checks miss a confirmed mismatch when two cues of one shader swap phases                                      | src/gpu/twins.ts:148 (elsewhere)                  |     4 |     1 | low      |
| D33 | A color held just below the gray cutoff can borrow a different hue on the GPU                                      | src/gpu/facing.ts:78 (huesPart)                   |     5 |     1 | low      |
