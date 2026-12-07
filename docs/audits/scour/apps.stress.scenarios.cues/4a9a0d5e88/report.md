# apps.stress.scenarios.cues: saturation

Repeated blind reviews of the area `apps.stress.scenarios.cues` (4 files, 532 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: D1 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $2.14. `skulkr scour report apps.stress.scenarios.cues` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   8 |        8 |   8 |   0 |          – |      – |        – | $0.16 |    $0.02 |     1.3 |
|   2 | codex  |        9 |   1 |        9 |   1 |   8 |        9.0 |    0.0 |     0.3% | $0.21 |    $0.04 |     2.1 |
|   3 | codex  |        8 |   2 |       11 |   3 |   0 |       13.0 |    2.0 |     7.4% | $0.19 |    $0.05 |     1.7 |
|   4 | codex  |        9 |   0 |       11 |   2 |   1 |       11.4 |    0.4 |     4.2% | $0.17 |    $0.07 |     1.7 |
|   5 | codex  |        8 |   1 |       12 |   1 |   3 |       12.1 |    0.1 |     0.9% | $0.23 |    $0.08 |     1.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       12 |       12.1 |    0.1 |     0.9% |       – |
| all sources | Chao2     |         5 |       12 |        5.0 |    0.1 |     0.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                      | where                                                 | first | codex | severity |
|-----|-----------------------------------------------------------------------------|-------------------------------------------------------|------:|------:|----------|
| D1  | The cue mix has no history for panel scrubbing                              | apps/stress/src/scenarios/cues/scenario.ts:40 (cues)  |     1 |     5 | medium   |
| D2  | Cue runs retain a full fixture snapshot per frame                           | apps/stress/src/scenarios/cues/scenario.ts:170 (step) |     1 |     5 | medium   |
| D3  | Fixture bars run backwards on narrow canvases                               | apps/stress/src/scenarios/cues/view.ts:14 (draw)      |     1 |     5 | medium   |
| D4  | The reference cuts a BACK fade short at a canceled follow                   | apps/stress/src/scenarios/cues/model.ts:107 (step)    |     1 |     5 | medium   |
| D5  | BACK can erase follows from the scenario statistics                         | apps/stress/src/scenarios/cues/scenario.ts:103 (go)   |     1 |     5 | medium   |
| D6  | A GO that interrupts a chain leaves the script's operator ahead of the desk | apps/stress/src/scenarios/cues/script.ts:82 (press)   |     1 |     5 | medium   |
| D7  | The script retains every past fader operation throughout a soak             | apps/stress/src/scenarios/cues/script.ts:61 (show)    |     1 |     5 | medium   |
| D8  | The browser cue demo advances from a frame counter                          | apps/stress/src/scenarios/cues/scenario.ts:166 (step) |     1 |     5 | medium   |
| D9  | The reference keeps raising a BACK cue after its fade-out starts.           | apps/stress/src/scenarios/cues/model.ts:115 (step)    |     2 |     2 | low      |
| D10 | Fixture bars overlap at larger canvas sizes.                                | apps/stress/src/scenarios/cues/view.ts:14 (draw)      |     3 |     2 | medium   |
| D11 | The follows counter lags while a follow chain is active.                    | apps/stress/src/scenarios/cues/scenario.ts:103 (go)   |     3 |     2 | low      |
| D12 | The mid-fade workload can schedule GO during a follow delay.                | apps/stress/src/scenarios/cues/script.ts:87 (press)   |     5 |     1 | low      |
