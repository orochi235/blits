# apps.stress.scenarios.deck: saturation

Repeated blind reviews of the area `apps.stress.scenarios.deck` (5 files, 523 lines) at the frozen commit
`d8b31a915a`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (5.5%). The next defect should cost about $0.25. `skulkr scour report apps.stress.scenarios.deck` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       14 |  14 |       14 |  14 |   0 |          – |      – |        – | $0.21 |    $0.02 |     1.9 |
|   2 | codex  |       13 |   4 |       18 |   9 |   9 |       20.3 |    2.3 |    11.1% | $0.21 |    $0.02 |     1.8 |
|   3 | codex  |       12 |   1 |       19 |   5 |   6 |       20.4 |    1.4 |     5.5% | $0.20 |    $0.03 |     2.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       19 |       20.4 |    1.4 |     5.5% |       – |
| all sources | Chao2     |         3 |       19 |        3.0 |    1.4 |     5.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                           | where                                                    | first | codex | severity |
|-----|----------------------------------------------------------------------------------|----------------------------------------------------------|------:|------:|----------|
| D1  | Builds appear fully opaque before their entrance starts                          | apps/stress/src/scenarios/deck/build.ts:20 (BUILD)       |     1 |     3 | medium   |
| D2  | Browser playback speed depends on the display refresh rate                       | apps/stress/src/scenarios/deck/scenario.ts:70 (step)     |     1 |     3 | medium   |
| D3  | Large decks forget slide starts that the presenter can still select              | apps/stress/src/scenarios/deck/build.ts:66 (build)       |     1 |     3 | medium   |
| D4  | The done watcher retains every previously resolved promise                       | apps/stress/src/scenarios/deck/done.ts:14 (doneWatch)    |     1 |     3 | medium   |
| D5  | Duplicate done reports are stamped with the frame that registered the promise    | apps/stress/src/scenarios/deck/done.ts:39 (hook)         |     1 |     2 | low      |
| D6  | Fresh runs use the same sync schedule for some checkpoints labeled 60 and 45 fps | apps/stress/src/scenarios/deck/scenario.ts:100 (check)   |     1 |     3 | medium   |
| D7  | Checkpoint comparison silently accepts nonfinite poses                           | apps/stress/src/scenarios/deck/scenario.ts:27 (same)     |     1 |     3 | medium   |
| D8  | Finished entrances can be counted as mid-build coverage                          | apps/stress/src/scenarios/deck/scenario.ts:55 (keep)     |     1 |     2 | medium   |
| D9  | Rechecking the same captured frames inflates coverage statistics                 | apps/stress/src/scenarios/deck/scenario.ts:107 (check)   |     1 |     1 | low      |
| D10 | Presses keep seeking through the deck while its mix is paused                    | apps/stress/src/scenarios/deck/script.ts:74 (act)        |     1 |     1 | medium   |
| D11 | A BACK roll at the first build advances and increments the backward count        | apps/stress/src/scenarios/deck/script.ts:85 (act)        |     1 |     3 | low      |
| D12 | Build labels fall outside their cards on short screens                           | apps/stress/src/scenarios/deck/view.ts:22 (draw)         |     1 |     3 | low      |
| D13 | A frame sampled by both reservoirs is checked and reported twice                 | apps/stress/src/scenarios/deck/scenario.ts:92 (check)    |     1 |     1 | low      |
| D14 | The presenter keeps an unbounded log of repeated seek failures                   | apps/stress/src/scenarios/deck/script.ts:55 (go)         |     1 |     1 | low      |
| D15 | Fresh comparison failures abort the check and discard its findings               | apps/stress/src/scenarios/deck/scenario.ts:99 (check)    |     2 |     2 | medium   |
| D16 | The last slide is displayed after all of its builds have ended                   | apps/stress/src/scenarios/deck/view.ts:8 (draw)          |     2 |     2 | medium   |
| D17 | Checkpoints are marked settled using a frame deadline instead of mix time        | apps/stress/src/scenarios/deck/script.ts:65 (go)         |     2 |     2 | medium   |
| D18 | The checker silently drops settled actions from long runs                        | apps/stress/src/scenarios/deck/scenario.ts:63 (record)   |     2 |     2 | medium   |
| D19 | A returned start mark can silently overwrite a known build start.                | apps/stress/src/scenarios/deck/build.ts:121 (markStarts) |     3 |     1 | medium   |
