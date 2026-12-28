# core.fold.contribution: saturation

Repeated blind reviews of the area `core.fold.contribution` (2 files, 922 lines) at the frozen commit
`d35ab013ad`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D52 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.39. `skulkr ledger report core.fold.contribution` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.38 |    $0.04 |     3.1 |
|   2 | codex  |        9 |   4 |       14 |   9 |   5 |       18.1 |    4.0 |    22.4% | $0.33 |    $0.05 |     2.8 |
|   3 | codex  |        9 |   3 |       17 |   9 |   5 |       22.4 |    5.4 |    20.7% | $0.33 |    $0.06 |     2.6 |
|   4 | codex  |       10 |   8 |       25 |  17 |   5 |       46.7 |   21.7 |    39.5% | $0.68 |    $0.07 |     4.4 |
|   5 | codex  |        7 |   1 |       26 |  14 |   9 |       34.7 |    8.7 |    25.8% | $0.43 |    $0.08 |     2.8 |
|   6 | codex  |       12 |   5 |       31 |  16 |  10 |       41.7 |   10.7 |    25.1% | $0.71 |    $0.09 |     5.2 |
|   7 | codex  |        4 |   4 |       35 |  20 |  10 |       52.1 |   17.1 |    31.2% | $0.24 |    $0.09 |     1.3 |
|   8 | codex  |        5 |   2 |       37 |  19 |  13 |       49.1 |   12.1 |    26.5% | $0.39 |    $0.09 |     2.7 |
|   9 | codex  |        3 |   1 |       38 |  19 |  13 |       50.3 |   12.3 |    25.8% | $0.29 |    $0.10 |     1.7 |
|  10 | codex  |        5 |   1 |       39 |  19 |  12 |       52.5 |   13.5 |    24.5% | $0.25 |    $0.10 |     1.5 |
|  11 | codex  |        6 |   3 |       42 |  22 |  12 |       60.3 |   18.3 |    26.8% | $0.51 |    $0.11 |     3.3 |
|  12 | codex  |        5 |   4 |       46 |  25 |  13 |       68.0 |   22.0 |    28.9% | $0.37 |    $0.11 |     2.7 |
|  13 | codex  |        7 |   4 |       50 |  26 |  16 |       69.5 |   19.5 |    27.4% | $0.40 |    $0.11 |     2.7 |
|  14 | codex  |        7 |   3 |       53 |  27 |  16 |       74.2 |   21.2 |    26.6% | $0.50 |    $0.11 |     3.1 |
|  15 | codex  |        5 |   0 |       53 |  26 |  13 |       77.3 |   24.3 |    24.8% | $0.31 |    $0.12 |     1.7 |
|  16 | codex  |        7 |   2 |       55 |  28 |  13 |       83.3 |   28.3 |    25.1% | $0.41 |    $0.12 |     2.6 |
|  17 | codex  |        6 |   0 |       55 |  26 |  15 |       76.2 |   21.2 |    21.8% | $0.38 |    $0.13 |     2.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       14 |       17.5 |    3.5 |    10.9% |       – |
| all sources | Chao2     |        17 |       55 |       17.0 |   21.2 |    21.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                          | where                                                                                          | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A bounded voice can wait forever for a subject to settle outside its bound                      | src/engine/fold/contribution.ts:91 (contribution)                                              |     1 |     2 | medium   |
| D2  | Leaving a weight bound can move the entire role later in the fold                               | src/engine/fold/contribution.ts:91 (contribution)                                              |     1 |     3 | medium   |
| D3  | Two atRest calls can disagree in the same frame with a gap-dependent weight                     | src/engine/fold/contribution.ts:658 (read)                                                     |     1 |     2 | medium   |
| D4  | A remapped retarget starts at the wrong mix-time speed                                          | src/engine/fold/contribution.ts:570 (slopeFor)                                                 |     1 |     3 | medium   |
| D5  | Seek catch-up skips updates made through setting.keep                                           | src/engine/fold/contribution.ts:323 (ahead)                                                    |     1 |     1 | medium   |
| D6  | Fixed-step callbacks read the sampling frame's elapsed time and pass at every tick              | src/engine/fold/contribution.ts:393 (tick)                                                     |     1 |     2 | medium   |
| D7  | A channel named __proto__ disappears from a blank pose                                          | src/engine/fold/blank.ts:24 (Pose)                                                             |     1 |     3 | low      |
| D8  | An owner's stateful weight keeps its future state after a mix seek back                         | src/engine/fold/weigh.ts:156 (ownerBase)                                                       |     1 |     2 | medium   |
| D9  | Motion history under an owner ignores rewinds inside the retained window                        | src/engine/fold/weigh.ts:100 (leastSince)                                                      |     1 |     2 | medium   |
| D10 | Pulling an unrelated channel can erase a retarget's measured speed                              | src/engine/fold/contribution.ts:568 (slopeFor)                                                 |     1 |     1 | medium   |
| D11 | A probe before the first sync can corrupt the samples used by the next retarget.                | src/engine/fold/contribution.ts:502 (samplesOf)                                                |     2 |     1 | medium   |
| D12 | An owned patch skips its final catch-up step when its owner rewinds it past its start.          | src/engine/fold/contribution.ts:162 (contribution)                                             |     2 |     1 | medium   |
| D13 | atRest can fold a role member that already left at rest.                                        | src/engine/fold/contribution.ts:652 (read)                                                     |     2 |     1 | medium   |
| D14 | A nested probe can misattribute an outer patch's event.                                         | src/engine/fold/contribution.ts:129 (contribution)                                             |     2 |     1 | medium   |
| D15 | A full-turn change is treated as motion on scalar angle channels                                | src/engine/fold/contribution.ts:582 (slopeFor)                                                 |     3 |     1 | low      |
| D16 | An extra delta field can crash a fade that waits for rest                                       | src/engine/fold/contribution.ts:609 (isRest)                                                   |     3 |     1 | medium   |
| D17 | Pausing an owner can advance a frozen child's state past its end                                | src/engine/fold/contribution.ts:273 (endFor)                                                   |     3 |     1 | medium   |
| D18 | Blank poses put the __proto__ channel ahead of kit channels declared before it                  | src/engine/fold/blank.ts:29 (blanks)                                                           |     4 |     3 | low      |
| D19 | A keys voice drops numeric stops on the __proto__ channel                                       | src/engine/fold/contribution.ts:262 (keyed)                                                    |     4 |     3 | low      |
| D20 | A retarget cannot save a numeric __proto__ channel as its starting value                        | src/engine/fold/contribution.ts:517 (baseFor)                                                  |     4 |     2 | low      |
| D21 | Blank pose creation calls a custom channel copier with the wrong receiver                       | src/engine/fold/blank.ts:31 (blanks)                                                           |     4 |     2 | medium   |
| D22 | In reduced-motion mode, fixed stepping replays time it has already covered                      | src/engine/fold/contribution.ts:392 (tick)                                                     |     4 |     2 | medium   |
| D23 | A nested probe of the same voice overwrites the outer callback's setting                        | src/engine/fold/weigh.ts:33 (prime)                                                            |     4 |     2 | medium   |
| D24 | Fixed-step send history grows without bound while a paused voice is scrubbed through its handle | src/engine/fold/contribution.ts:462 (logSend)                                                  |     4 |     2 | medium   |
| D25 | A delayed track under a nonlinear remap leaves at the wrong speed                               | src/engine/fold/contribution.ts:594 (slopeFor)                                                 |     4 |     1 | medium   |
| D26 | Probing the same subject twice in one frame can change a stepped voice's weight                 | src/engine/fold/contribution.ts:138 (contribution)                                             |     5 |     2 | medium   |
| D27 | Turning reduced motion off replays fixed steps that a reduced-motion sample already covered     | src/engine/fold/contribution.ts:186 (contribution)                                             |     6 |     1 | medium   |
| D28 | Fixed-step catch-up rewrites elapsed times from before a rate change using the new rate         | src/engine/fold/contribution.ts:412 (tick)                                                     |     6 |     1 | medium   |
| D29 | A changed level reweights a cached function result that was computed at the old weight          | src/engine/fold/contribution.ts:145 (contribution)                                             |     6 |     1 | medium   |
| D30 | An owner's level weight stays stale when the level changes between probes                       | src/engine/fold/weigh.ts:138 (ownerBase)                                                       |     6 |     1 | medium   |
| D31 | A dry fold overwrites the weight already reported for a probed subject                          | src/engine/fold/contribution.ts:700 (read)                                                     |     6 |     1 | medium   |
| D32 | A foreign floating-point array can throw when its bounds have valid endpoints                   | src/engine/fold/typed-bounds.ts:28 (fitting)                                                   |     – |     0 | low      |
| D33 | Fade-at-rest treats different foreign DataViews as equal                                        | src/engine/fold/rest-equality.ts:5 (indexed)                                                   |     – |     0 | low      |
| D34 | Copying a DataView rest makes its channel report movement with no voices                        | src/engine/fold/rest-equality.ts:27 (near)                                                     |     – |     0 | medium   |
| D35 | Rest comparison ignores symbol-keyed channel fields, so differences in them go unnoticed        | src/engine/fold/rest-equality.ts:28 (near)                                                     |     – |     0 | low      |
| D36 | A copied Date inside a resting value makes atRest return false                                  | src/engine/fold/rest-equality.ts:27 (near)                                                     |     – |     0 | medium   |
| D37 | Foreign floating-point typed arrays are clamped to integer endpoints                            | src/engine/fold/typed-bounds.ts:27 (fitting)                                                   |     – |     0 | low      |
| D38 | Rest comparison ignores symbol-keyed fields of plain values                                     | src/engine/fold/rest-equality.ts:28 (near)                                                     |     – |     0 | low      |
| D39 | Rest comparison treats distinct iframe DataViews as empty arrays                                | src/engine/fold/rest-equality.ts:5 (indexed)                                                   |     – |     0 | low      |
| D40 | A nested probe overwrites the outer fixed step's send cutoff                                    | src/engine/fold/contribution.ts:556 (tick)                                                     |     7 |     5 | medium   |
| D41 | A fixed step that throws after sending can send the same event again on retry                   | src/engine/fold/contribution.ts:544 (tick)                                                     |     7 |     1 | medium   |
| D42 | Capped seek restoration invents steps on frames that never sampled the subject                  | src/engine/fold/contribution.ts:515 (tick)                                                     |     7 |     4 | medium   |
| D43 | Active subjects retain expired send history after their last event                              | src/engine/fold/step-sends.ts:45 (logSend)                                                     |     7 |     1 | low      |
| D44 | A dry rest fold reuses a delta calculated at a different weight                                 | src/engine/fold/contribution.ts:829 (read)                                                     |     8 |     2 | medium   |
| D45 | A failed state initializer marks the record rebuilt before it has fresh state                   | src/engine/fold/contribution.ts:41 (rebuild)                                                   |     8 |     4 | medium   |
| D46 | A bounded member can move its role ahead of an intervening voice before its stagger ends        | src/engine/fold/contribution.ts:97 (contribution)                                              |     9 |     1 | medium   |
| D47 | A dry rest fold can weigh a subject with another subject's historical host                      | src/engine/fold/contribution.ts:829 (read)                                                     |    10 |     1 | medium   |
| D48 | An atRest call from inside a step can replace that step's subject state                         | src/engine/fold/contribution.ts:151 (contribution), src/engine/fold/contribution.ts:827 (read) |    11 |     1 | medium   |
| D49 | A nested subject's send is logged as a send from the outer step                                 | src/engine/fold/contribution.ts:543 (tick)                                                     |    11 |     1 | medium   |
| D50 | A remapped retarget can jump away from the current value on its first read                      | src/engine/fold/contribution.ts:259 (contribution)                                             |    11 |     5 | medium   |
| D51 | Advancing before the first post-seek probe drops capped steps already on the tape               | src/engine/fold/contribution.ts:504 (tick)                                                     |    12 |     4 | medium   |
| D52 | Rebuilding a voice erases capped batches still needed to seek into its prior state              | src/engine/fold/contribution.ts:53 (rebuild)                                                   |    12 |     5 | medium   |
| D53 | Capped seek replay gives historical steps the destination frame's weight                        | src/engine/fold/contribution.ts:553 (tick)                                                     |    12 |     5 | medium   |
| D54 | Seek replay replaces a reduced-motion step with ordinary fixed ticks                            | src/engine/fold/contribution.ts:241 (contribution)                                             |    12 |     3 | medium   |
| D55 | Seeking before a subject has taken any fixed steps invents reads at intervening syncs           | src/engine/fold/step-batches.ts:60 (batchEnds)                                                 |    13 |     2 | medium   |
| D56 | A one-second cap drops the sixtieth step on a 60 Hz grid                                        | src/engine/fold/contribution.ts:500 (tick)                                                     |    13 |     1 | low      |
| D57 | Capped history replays steps skipped before a callback threw                                    | src/engine/fold/step-batches.ts:22 (noteBatch)                                                 |    13 |     5 | medium   |
| D58 | A new branch can inherit fixed-step state computed with the discarded branch's weight           | src/engine/fold/contribution.ts:437 (ahead)                                                    |    13 |     1 | medium   |
| D59 | Pulls can supply retarget speed from frames older than the latest pull                          | src/engine/fold/contribution.ts:737 (slopeFor)                                                 |    14 |     1 | medium   |
| D60 | A delayed retarget leaves at the wrong speed after a rate change                                | src/engine/fold/contribution.ts:724 (slopeFor)                                                 |    14 |     2 | medium   |
| D61 | A cached rest read can leave a stateful signal classified as stateless                          | src/engine/fold/contribution.ts:856 (read)                                                     |    14 |     1 | low      |
| D62 | Capped batch history grows indefinitely when a sampler keeps throwing                           | src/engine/fold/step-batches.ts:26 (noteBatch)                                                 |    16 |     1 | low      |
| D63 | Paged seeks lose the capped batch boundaries needed to restore sparse probes                    | src/engine/fold/step-batches.ts:27 (noteBatch)                                                 |    16 |     2 | medium   |
