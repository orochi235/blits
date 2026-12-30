# apps.stress.scenarios.deck: saturation

Repeated blind reviews of the area `apps.stress.scenarios.deck` (5 files, 523 lines) at the frozen commit
`d8b31a915a`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D51 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.25. `skulkr ledger report apps.stress.scenarios.deck` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       14 |  14 |       14 |  14 |   0 |          – |      – |        – | $0.21 |    $0.02 |     1.9 |
|   2 | codex  |       13 |   4 |       18 |   9 |   9 |       20.3 |    2.3 |    11.1% | $0.21 |    $0.02 |     1.8 |
|   3 | codex  |       12 |   1 |       19 |   5 |   6 |       20.4 |    1.4 |     5.5% | $0.20 |    $0.03 |     2.1 |
|   4 | codex  |        3 |   3 |       22 |   8 |   6 |       26.0 |    4.0 |    12.1% | $0.21 |    $0.04 |     1.3 |
|   5 | codex  |        6 |   5 |       27 |  12 |   7 |       35.2 |    8.2 |    18.6% | $0.23 |    $0.04 |     1.4 |
|   6 | codex  |        5 |   4 |       31 |  15 |   8 |       42.7 |   11.7 |    22.5% | $0.25 |    $0.04 |     1.5 |
|   7 | codex  |        3 |   1 |       32 |  15 |   8 |       44.1 |   12.1 |    22.0% | $0.19 |    $0.05 |     1.0 |
|   8 | codex  |        6 |   3 |       35 |  16 |   9 |       47.4 |   12.4 |    21.5% | $0.22 |    $0.05 |     1.3 |
|   9 | codex  |        5 |   1 |       36 |  15 |  10 |       46.0 |   10.0 |    18.6% | $0.21 |    $0.05 |     1.0 |
|  10 | codex  |        1 |   0 |       36 |  15 |  10 |       46.1 |   10.1 |    18.7% | $0.17 |    $0.06 |     0.9 |
|  11 | codex  |        4 |   4 |       40 |  19 |  10 |       56.4 |   16.4 |    23.2% | $0.28 |    $0.06 |     2.2 |
|  12 | codex  |        7 |   4 |       44 |  20 |  13 |       58.1 |   14.1 |    22.1% | $0.25 |    $0.06 |     1.7 |
|  13 | codex  |        4 |   2 |       46 |  22 |  11 |       66.3 |   20.3 |    23.9% | $0.28 |    $0.06 |     2.1 |
|  14 | codex  |        5 |   1 |       47 |  20 |  14 |       60.3 |   13.3 |    20.1% | $0.27 |    $0.07 |     2.0 |
|  15 | codex  |        5 |   3 |       50 |  23 |  13 |       69.0 |   19.0 |    22.4% | $0.26 |    $0.07 |     1.7 |
|  16 | codex  |        5 |   5 |       55 |  28 |  13 |       83.3 |   28.3 |    26.4% | $0.33 |    $0.07 |     2.4 |
|  17 | codex  |        4 |   2 |       57 |  28 |  15 |       81.6 |   24.6 |    25.2% | $0.27 |    $0.07 |     1.6 |
|  18 | codex  |        6 |   4 |       61 |  31 |  15 |       91.3 |   30.3 |    26.7% | $0.30 |    $0.07 |     1.7 |
|  19 | codex  |        4 |   0 |       61 |  29 |  15 |       87.6 |   26.6 |    24.1% | $0.25 |    $0.08 |     1.5 |
|  20 | codex  |        5 |   1 |       62 |  29 |  15 |       88.6 |   26.6 |    23.1% | $0.35 |    $0.08 |     2.1 |
|  21 | codex  |        7 |   2 |       64 |  29 |  16 |       89.0 |   25.0 |    22.0% | $0.31 |    $0.08 |     1.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       14 |       19.0 |    5.0 |    16.7% |       – |
| all sources | Chao2     |        21 |       64 |       21.0 |   25.0 |    22.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                              | where                                                         | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------|---------------------------------------------------------------|------:|------:|----------|
| D1  | Builds appear fully opaque before their entrance starts                                             | apps/stress/src/scenarios/deck/build.ts:20 (BUILD)            |     1 |     3 | medium   |
| D2  | Browser playback speed depends on the display refresh rate                                          | apps/stress/src/scenarios/deck/scenario.ts:70 (step)          |     1 |     3 | medium   |
| D3  | Large decks forget slide starts that the presenter can still select                                 | apps/stress/src/scenarios/deck/build.ts:66 (build)            |     1 |     3 | medium   |
| D4  | The done watcher retains every previously resolved promise                                          | apps/stress/src/scenarios/deck/done.ts:14 (doneWatch)         |     1 |     3 | medium   |
| D5  | Duplicate done reports are stamped with the frame that registered the promise                       | apps/stress/src/scenarios/deck/done.ts:39 (hook)              |     1 |     2 | low      |
| D6  | Fresh runs use the same sync schedule for some checkpoints labeled 60 and 45 fps                    | apps/stress/src/scenarios/deck/scenario.ts:100 (check)        |     1 |     3 | medium   |
| D7  | Checkpoint comparison silently accepts nonfinite poses                                              | apps/stress/src/scenarios/deck/scenario.ts:27 (same)          |     1 |     3 | medium   |
| D8  | Finished entrances can be counted as mid-build coverage                                             | apps/stress/src/scenarios/deck/scenario.ts:55 (keep)          |     1 |     2 | medium   |
| D9  | Rechecking the same captured frames inflates coverage statistics                                    | apps/stress/src/scenarios/deck/scenario.ts:107 (check)        |     1 |     1 | low      |
| D10 | Presses keep seeking through the deck while its mix is paused                                       | apps/stress/src/scenarios/deck/script.ts:74 (act)             |     1 |     1 | medium   |
| D11 | A BACK roll at the first build advances and increments the backward count                           | apps/stress/src/scenarios/deck/script.ts:85 (act)             |     1 |     3 | low      |
| D12 | Build labels fall outside their cards on short screens                                              | apps/stress/src/scenarios/deck/view.ts:22 (draw)              |     1 |     3 | low      |
| D13 | A frame sampled by both reservoirs is checked and reported twice                                    | apps/stress/src/scenarios/deck/scenario.ts:92 (check)         |     1 |     1 | low      |
| D14 | The presenter keeps an unbounded log of repeated seek failures                                      | apps/stress/src/scenarios/deck/script.ts:55 (go)              |     1 |     1 | low      |
| D15 | Fresh comparison failures abort the check and discard its findings                                  | apps/stress/src/scenarios/deck/scenario.ts:99 (check)         |     2 |     2 | medium   |
| D16 | The last slide is displayed after all of its builds have ended                                      | apps/stress/src/scenarios/deck/view.ts:8 (draw)               |     2 |     2 | medium   |
| D17 | Checkpoints are marked settled using a frame deadline instead of mix time                           | apps/stress/src/scenarios/deck/script.ts:65 (go)              |     2 |     2 | medium   |
| D18 | The checker silently drops settled actions from long runs                                           | apps/stress/src/scenarios/deck/scenario.ts:63 (record)        |     2 |     2 | medium   |
| D19 | A returned start mark can silently overwrite a known build start.                                   | apps/stress/src/scenarios/deck/build.ts:121 (markStarts)      |     3 |     1 | medium   |
| D20 | A seek that lands at the wrong time can pass the deck check                                         | apps/stress/src/scenarios/deck/script.ts:51 (go)              |     4 |     1 | medium   |
| D21 | Deck cards clip in narrow browser panes                                                             | apps/stress/src/scenarios/deck/view.ts:24 (draw)              |     4 |     5 | low      |
| D22 | A pasted deck size can freeze the stress page during construction                                   | apps/stress/src/scenarios/deck/build.ts:67 (build)            |     4 |     1 | low      |
| D23 | A duplicate start mark can hide an incorrect start timestamp                                        | apps/stress/src/scenarios/deck/build.ts:122 (checkStartMarks) |     5 |     2 | medium   |
| D24 | A deck that throws during setup leaves its mix open                                                 | apps/stress/src/scenarios/deck/build.ts:67 (build)            |     5 |     2 | medium   |
| D25 | A replacement done promise can be reported late on the frame it resolves                            | apps/stress/src/scenarios/deck/done.ts:56 (doneWatch.scan)    |     5 |     1 | low      |
| D26 | One replay exception suppresses nonfinite-pose checks for the live run and the other replay         | apps/stress/src/scenarios/deck/scenario.ts:115 (deck.check)   |     5 |     2 | low      |
| D27 | Failed BACK and jump seeks inflate the action counts                                                | apps/stress/src/scenarios/deck/script.ts:87 (presenter.act)   |     5 |     1 | low      |
| D28 | Headless step timings include a full pass over the benchmark's promise checker                      | apps/stress/src/scenarios/deck/scenario.ts:71 (step)          |     6 |     1 | medium   |
| D29 | The deck's opening entrance has no replay coverage before the first press                           | apps/stress/src/scenarios/deck/scenario.ts:64 (record)        |     6 |     2 | medium   |
| D30 | The replay sample can miss all frames inside an entrance                                            | apps/stress/src/scenarios/deck/scenario.ts:65 (record)        |     6 |     3 | medium   |
| D31 | A failed first press still schedules a purported mid-build follow-up                                | apps/stress/src/scenarios/deck/script.ts:100 (act)            |     6 |     3 | low      |
| D32 | A missing scheduled build start leaves the stress run successful                                    | apps/stress/src/scenarios/deck/build.ts:128 (checkStartMarks) |     7 |     1 | medium   |
| D33 | Presenter and replay seek to calculated times instead of the deck's start marks                     | apps/stress/src/scenarios/deck/script.ts:51 (go)              |     8 |     1 | medium   |
| D34 | A short run can pass without ever comparing the deck with a fresh replay                            | apps/stress/src/scenarios/deck/scenario.ts:79 (check)         |     8 |     1 | low      |
| D35 | The done checker drops unresolved completions at the end of the run                                 | apps/stress/src/scenarios/deck/done.ts:58 (scan)              |     8 |     1 | low      |
| D36 | An early completion can escape the done watcher when the build ends on the next frame               | apps/stress/src/scenarios/deck/done.ts:34 (hook)              |     9 |     1 | medium   |
| D37 | A completion handler from before a rewind can make the next valid completion look duplicate         | apps/stress/src/scenarios/deck/done.ts:64 (hook)              |    11 |     3 | low      |
| D38 | One nonfinite channel prevents the replay checker from comparing every finite channel               | apps/stress/src/scenarios/deck/scenario.ts:174 (check)        |    11 |     2 | medium   |
| D39 | The final completion check can advance a frame for promises that have already resolved              | apps/stress/src/scenarios/deck/scenario.ts:97 (settleDone)    |    11 |     1 | low      |
| D40 | Build labels can extend beyond their cards and be clipped by the canvas                             | apps/stress/src/scenarios/deck/view.ts:34 (draw)              |    11 |     5 | low      |
| D41 | A missed seek counts the previous target as superseded                                              | apps/stress/src/scenarios/deck/script.ts:70 (go)              |    12 |     2 | low      |
| D42 | A backward press can erase a pending completion failure                                             | apps/stress/src/scenarios/deck/done.ts:87 (scan)              |    12 |     2 | medium   |
| D43 | A recycled completion promise passes as a fresh resolution                                          | apps/stress/src/scenarios/deck/done.ts:45 (hook)              |    12 |     1 | medium   |
| D44 | An extra start mark outside the slide window escapes the uniqueness check                           | apps/stress/src/scenarios/deck/build.ts:133 (checkStartMarks) |    12 |     1 | low      |
| D45 | A fresh replay can fail its start-mark check and still be accepted                                  | apps/stress/src/scenarios/deck/scenario.ts:133 (check)        |    13 |     3 | medium   |
| D46 | Coverage counts checkpoints whose pose comparison was skipped                                       | apps/stress/src/scenarios/deck/scenario.ts:172 (check)        |    13 |     1 | low      |
| D47 | A build that never transitions to done can pass the completion check                                | apps/stress/src/scenarios/deck/done.ts:75 (scan)              |    14 |     1 | medium   |
| D48 | Rotating done promises can make the final completion check hang                                     | apps/stress/src/scenarios/deck/done.ts:44 (hook)              |    15 |     1 | medium   |
| D49 | Fresh replays can compare poses at the wrong mix time                                               | apps/stress/src/scenarios/deck/scenario.ts:141 (check)        |    15 |     1 | medium   |
| D50 | A debugger hold queues presenter presses that the script reports as failed                          | apps/stress/src/scenarios/deck/script.ts:62 (go)              |    15 |     1 | medium   |
| D51 | A second ending can pass the done check without its own done resolution                             | apps/stress/src/scenarios/deck/done.ts:124 (end)              |    16 |     5 | medium   |
| D52 | The done watcher accepts voices that end before their slide is over                                 | apps/stress/src/scenarios/deck/done.ts:190 (scan)             |    16 |     3 | medium   |
| D53 | Scrubbing before the last target records false mid-build samples                                    | apps/stress/src/scenarios/deck/scenario.ts:81 (record)        |    16 |     2 | low      |
| D54 | A voice can become done after its grace period without a finding being reported                     | apps/stress/src/scenarios/deck/done.ts:201 (scan)             |    16 |     4 | medium   |
| D55 | Deck cards overlap on a short stress canvas                                                         | apps/stress/src/scenarios/deck/view.ts:19 (draw)              |    16 |     2 | low      |
| D56 | A nonfinite 60 fps replay value masks a mismatch between the finite live and 45 fps values          | apps/stress/src/scenarios/deck/scenario.ts:210 (check)        |    17 |     3 | medium   |
| D57 | A debugger can make a scheduled mid-build press fire after the build has settled                    | apps/stress/src/scenarios/deck/script.ts:97 (act)             |    17 |     1 | low      |
| D58 | A backward seek can hide reuse of an already-resolved done promise                                  | apps/stress/src/scenarios/deck/done.ts:197 (scan)             |    18 |     3 | medium   |
| D59 | A backward seek can carry an overdue ending's grace into a new pass                                 | apps/stress/src/scenarios/deck/done.ts:223 (scan)             |    18 |     1 | low      |
| D60 | Start mark validation accepts a mark attributed to the wrong voice                                  | apps/stress/src/scenarios/deck/build.ts:141 (checkStartMarks) |    18 |     1 | low      |
| D61 | A seek that throws after landing leaves the previous press eligible for sampling                    | apps/stress/src/scenarios/deck/script.ts:68 (go)              |    18 |     2 | medium   |
| D62 | Closing a deck leaves its completion watcher subscribed to seeks                                    | apps/stress/src/scenarios/deck/scenario.ts:249 (deck close)   |    20 |     1 | low      |
| D63 | One failed replay suppresses comparison of the live run with the replay that succeeded              | apps/stress/src/scenarios/deck/scenario.ts:191 (check)        |    21 |     1 | medium   |
| D64 | An early done resolution goes unreported when its promise is replaced while the voice is still live | apps/stress/src/scenarios/deck/done.ts:209 (scan)             |    21 |     1 | medium   |
