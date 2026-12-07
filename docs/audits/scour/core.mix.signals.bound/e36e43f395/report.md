# core.mix.signals.bound: saturation

Repeated blind reviews of the area `core.mix.signals.bound` (2 files, 499 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.07. `skulkr scour report core.mix.signals.bound` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.23 |    $0.03 |     1.6 |
|   2 | codex  |        9 |   5 |       12 |   8 |   4 |       16.0 |    4.0 |    25.0% | $0.25 |    $0.04 |     2.3 |
|   3 | codex  |        8 |   3 |       15 |  10 |   1 |       30.0 |   15.0 |    37.9% | $0.25 |    $0.05 |     2.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       15 |       30.0 |   15.0 |    37.9% |       – |
| all sources | Chao2     |         3 |       15 |        3.0 |   15.0 |    37.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                | where                                            | first | codex | severity |
|-----|---------------------------------------------------------------------------------------|--------------------------------------------------|------:|------:|----------|
| D1  | A negative ball radius admits subjects on the general path but excludes them on lanes | src/engine/mix/signals/bound.ts:286 (inBound)    |     1 |     3 | low      |
| D2  | A finder is called again when the same frame refills its lanes                        | src/engine/mix/signals/bound.ts:328 (runBounded) |     1 |     3 | medium   |
| D3  | A nested probe can overwrite the indices a bounded fill is still visiting             | src/engine/mix/signals/bound.ts:340 (runBounded) |     1 |     3 | medium   |
| D4  | The clipping check uses the previous sample's loop pass                               | src/engine/mix/signals/bound.ts:208 (check)      |     1 |     2 | low      |
| D5  | Watching balls can take exponential time for shared signal dependencies               | src/engine/mix/signals/around.ts:16 (eachBall)   |     1 |     1 | low      |
| D6  | An around signal shared across mixes is clipped using the receiving mix's positions   | src/engine/mix/signals/bound.ts:99 (confine)     |     1 |     3 | medium   |
| D7  | An overshooting around easing returns weights outside the signal range                | src/engine/mix/signals/around.ts:87 (around)     |     1 |     1 | low      |
| D8  | Finder evaluation on a projection uses and mutates the live frame's cache             | src/engine/mix/signals/bound.ts:292 (inBound)    |     2 |     1 | medium   |
| D9  | An always-general bounded voice retains dropped subject records                       | src/engine/mix/signals/bound.ts:115 (confine)    |     2 |     1 | medium   |
| D10 | A projected drop can leave a subject visible to an around signal                      | src/engine/mix/signals/around.ts:71 (around)     |     2 |     1 | medium   |
| D11 | A NaN ball coordinate invalidates every lane probe                                    | src/engine/mix/signals/around.ts:48 (ballsStand) |     2 |     1 | low      |
| D12 | An invalid finder index suppresses a separate clipping warning                        | src/engine/mix/signals/bound.ts:235 (check)      |     2 |     1 | low      |
| D13 | Bound diagnostics call signals on subjects their target excludes                      | src/engine/mix/signals/bound.ts:231 (check)      |     3 |     1 | medium   |
| D14 | A finder can mark an index that has never been handed out                             | src/engine/mix/signals/bound.ts:272 (mark)       |     3 |     1 | low      |
| D15 | Bound diagnostics reinitialize kept state on every access                             | src/engine/mix/signals/bound.ts:222 (check)      |     3 |     1 | low      |
