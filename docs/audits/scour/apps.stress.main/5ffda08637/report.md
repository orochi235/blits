# apps.stress.main: saturation

Repeated blind reviews of the area `apps.stress.main` (10 files, 774 lines) at the frozen commit
`5ffda08637`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.43, or 40 occasions have run.
Stopped: D61 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.16. `skulkr ledger report apps.stress.main` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       13 |  11 |       12 |  12 |   0 |          – |      – |        – | $0.17 |    $0.01 |     2.2 |
|   2 | codex  |       19 |  10 |       22 |  14 |   8 |       28.1 |    6.1 |    21.8% | $0.25 |    $0.02 |     2.2 |
|   3 | codex  |       11 |   1 |       23 |  11 |   6 |       29.7 |    6.7 |    17.4% | $0.13 |    $0.02 |     1.3 |
|   4 | codex  |        5 |   5 |       28 |  16 |   6 |       44.0 |   16.0 |    27.8% | $0.35 |    $0.03 |     1.9 |
|   5 | codex  |        5 |   2 |       30 |  15 |   9 |       40.0 |   10.0 |    22.6% | $0.31 |    $0.04 |     1.1 |
|   6 | codex  |        7 |   3 |       33 |  17 |   7 |       50.2 |   17.2 |    25.2% | $0.40 |    $0.05 |     1.9 |
|   7 | codex  |        4 |   0 |       33 |  17 |   7 |       50.7 |   17.7 |    24.5% | $0.32 |    $0.06 |     1.2 |
|   8 | codex  |        4 |   0 |       33 |  16 |   8 |       47.0 |   14.0 |    21.5% | $0.30 |    $0.07 |     1.4 |
|   9 | codex  |        5 |   5 |       38 |  21 |   8 |       62.5 |   24.5 |    27.4% | $0.26 |    $0.07 |     1.8 |
|  10 | codex  |        4 |   2 |       40 |  21 |  10 |       59.8 |   19.8 |    25.7% | $0.29 |    $0.07 |     1.6 |
|  11 | codex  |        5 |   2 |       42 |  22 |   9 |       66.4 |   24.4 |    25.7% | $0.28 |    $0.07 |     2.0 |
|  12 | codex  |        4 |   0 |       42 |  20 |  11 |       58.7 |   16.7 |    21.9% | $0.26 |    $0.08 |     1.6 |
|  13 | codex  |        7 |   3 |       45 |  22 |  11 |       65.3 |   20.3 |    22.6% | $0.29 |    $0.08 |     2.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       12 |       16.8 |    4.8 |    19.2% |       – |
| all sources | Chao2     |        16 |       65 |       13.0 |   32.9 |    20.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                      | where                                                | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------|------------------------------------------------------|------:|------:|----------|
| D1  | Prototype properties are accepted as CLI flags                                              | apps/stress/src/flags.ts:44 (parse)                  |     – |     0 | medium   |
| D2  | Inherited registry properties are accepted as scenario names                                | apps/stress/src/run.ts:200 (main)                    |     – |     0 | medium   |
| D3  | Same-second runs overwrite each other's results                                             | apps/stress/src/run.ts:85 (run)                      |     – |     0 | medium   |
| D4  | Pruning can delete an active soak                                                           | apps/stress/src/run.ts:60 (prune)                    |     1 |     1 | medium   |
| D5  | Concurrent pruning can abort a new run                                                      | apps/stress/src/run.ts:60 (prune)                    |     – |     0 | medium   |
| D6  | Frame writes queue in memory until the workload finishes                                    | apps/stress/src/run.ts:102 (run)                     |     – |     0 | medium   |
| D7  | A failed workload can leave its scenario and log stream open                                | apps/stress/src/run.ts:124 (run)                     |     – |     0 | medium   |
| D8  | Soak duration can round down to zero frames                                                 | apps/stress/src/registry.ts:50 (kiosk framesFor)     |     – |     0 | low      |
| D9  | Browser playback speed depends on display refresh rate                                      | apps/stress/src/main.ts:54 (tick)                    |     – |     0 | medium   |
| D10 | Kiosk size does not change the browser run length                                           | apps/stress/src/main.ts:69 (tick)                    |     – |     0 | medium   |
| D11 | Failed browser restarts discard the working scenario                                        | apps/stress/src/main.ts:27 (start)                   |     – |     0 | medium   |
| D12 | Short viewports can clip content with no way to scroll to it                                | apps/stress/src/app.css:15 (viewport styles)         |     – |     0 | low      |
| D13 | CLI accepts frame counts that the loop cannot reach                                         | apps/stress/src/flags.ts:18 (count)                  |     – |     0 | low      |
| D14 | Large accepted seeds produce runs that pruning never sees                                   | apps/stress/src/run.ts:56 (prune)                    |     – |     0 | low      |
| D15 | Grid cells with invalid readings inherit another cell's color                               | apps/stress/src/grid.ts:23 (grid)                    |     – |     0 | low      |
| D16 | The browser starts runs with inputs that violate the controls' constraints.                 | apps/stress/src/main.ts:31 (start)                   |     – |     0 | low      |
| D17 | The fallback view renders the idle animation as a constant black square.                    | apps/stress/src/grid.ts:16 (grid)                    |     – |     0 | medium   |
| D18 | The seed parser silently accepts values that alias another seed.                            | apps/stress/src/flags.ts:29 (seed rule)              |     – |     0 | low      |
| D19 | The frame cap measures UTF-16 code units instead of output bytes.                           | apps/stress/src/run.ts:95 (write)                    |     – |     0 | low      |
| D20 | Window summaries can be mistaken for per-frame records.                                     | apps/stress/src/digest.ts:28 (digest)                |     – |     0 | low      |
| D21 | The stress page never mounts the debug panel.                                               | apps/stress/src/main.ts:77 (browser initialization)  |     – |     0 | medium   |
| D22 | Browser demos skip the focus-loss settle                                                    | apps/stress/src/main.ts:70 (tick)                    |     1 |     1 | medium   |
| D23 | The browser playback clock bypasses the mix's playback controls.                            | apps/stress/src/main.ts:98 (tick)                    |     1 |     3 | medium   |
| D24 | Invalid controls can leave the current scenario stuck at its last frame.                    | apps/stress/src/main.ts:117 (tick)                   |     1 |     3 | medium   |
| D25 | Rejecting a scenario change can leave the scenario picker and size control out of sync.     | apps/stress/src/main.ts:42 (start)                   |     1 |     3 | medium   |
| D26 | The stress canvas shrinks when the page needs to scroll.                                    | apps/stress/src/app.css:78 (canvas)                  |     1 |     1 | low      |
| D27 | Finite readings can produce invalid grid colors.                                            | apps/stress/src/grid.ts:43 (drawGrid)                |     1 |     3 | low      |
| D28 | The first mix is built before panel history is installed on a panel-enabled page.           | apps/stress/src/main.ts:17 (panel initialization)    |     1 |     2 | medium   |
| D29 | An oversized kiosk duration can prevent browser replay from restarting.                     | apps/stress/src/main.ts:62 (start)                   |     1 |     2 | low      |
| D30 | Pruning can delete regular files in a custom output root.                                   | apps/stress/src/dirs.ts:35 (prune)                   |     1 |     3 | medium   |
| D31 | The seed parser silently interprets a blank seed as zero.                                   | apps/stress/src/flags.ts:31 (RULES.seed)             |     1 |     2 | low      |
| D32 | A teardown error can mask the benchmark's primary failure.                                  | apps/stress/src/run.ts:78 (run)                      |     1 |     3 | low      |
| D33 | Digest reports success for an empty or headerless capture.                                  | apps/stress/src/digest.ts:21 (digest)                |     1 |     2 | low      |
| D34 | Digest can treat a partial capture from a failed run as a successful sample.                | apps/stress/src/digest.ts:21 (digest)                |     2 |     1 | medium   |
| D35 | A run can continue after its directory heartbeat becomes stale.                             | apps/stress/src/play.ts:76 (play)                    |     2 |     2 | medium   |
| D36 | The browser plays kiosk sizes that the CLI rejects as unplayable.                           | apps/stress/src/main.ts:62 (start)                   |     2 |     1 | low      |
| D37 | The browser rejects workload sizes below 0.1 that the CLI accepts.                          | apps/stress/src/main.ts:48 (start)                   |     2 |     1 | low      |
| D38 | Window aggregation can exhaust memory before the output cap takes effect.                   | apps/stress/src/play.ts:48 (play)                    |     2 |     1 | medium   |
| D39 | The synchronous scenario check prevents done handlers from running during final checks.     | apps/stress/src/scenario.ts:24 (Scenario.check)      |     2 |     1 | medium   |
| D40 | A run can record the Git revision of an unrelated checkout.                                 | apps/stress/src/run.ts:24 (git)                      |     2 |     1 | medium   |
| D41 | A narrow viewport clips the live readout.                                                   | apps/stress/src/app.css:71 (.readout)                |     2 |     1 | low      |
| D42 | An empty output root passes flag validation and fails during filesystem setup.              | apps/stress/src/flags.ts:35 (RULES.root)             |     2 |     2 | low      |
| D43 | A feed size accepted by the CLI can hang the first frame.                                   | apps/stress/src/flags.ts:27 (RULES.size)             |     2 |     1 | low      |
| D44 | Browser catch-up steps run before prior frames' completion handlers.                        | apps/stress/src/main.ts:102 (tick)                   |     3 |     1 | medium   |
| D45 | Recorder backpressure waits forever if the stream closes before draining                    | apps/stress/src/records.ts:36 (createRecorder.drain) |     – |     0 | medium   |
| D46 | Recorder leaves write errors unhandled when the queue stays below the high-water mark       | apps/stress/src/records.ts:36 (createRecorder.drain) |     – |     0 | medium   |
| D47 | A small recording cap can be exceeded by the cap marker alone                               | apps/stress/src/records.ts:28 (createRecorder.write) |     – |     0 | low      |
| D48 | Recorder writes invalid JSON lines for undefined records                                    | apps/stress/src/records.ts:24 (createRecorder.write) |     – |     0 | low      |
| D49 | Ending a recorder leaves completion listeners attached                                      | apps/stress/src/records.ts:40 (createRecorder.end)   |     – |     0 | low      |
| D50 | Digest throws away a capture's readable timings when its last record is only partly written | apps/stress/src/digest.ts:41 (digest)                |     4 |     5 | medium   |
| D51 | The registry's size check passes heatmap sizes that cannot be built                         | apps/stress/src/registry.ts:17 (sizeFault)           |     4 |     1 | medium   |
| D52 | A malformed size edit in the browser silently starts the run at the default size            | apps/stress/src/main.ts:65 (start)                   |     4 |     5 | medium   |
| D53 | Pruning can delete a capture while that run's final check is still running                  | apps/stress/src/run.ts:79 (run)                      |     4 |     5 | medium   |
| D54 | A partly written findings file makes digest treat the capture as complete                   | apps/stress/src/digest.ts:48 (digest)                |     4 |     2 | low      |
| D55 | Capped windowed captures report the end of the first omitted window as the cutoff           | apps/stress/src/play.ts:68 (play)                    |     5 |     1 | low      |
| D56 | Browser catch-up skips the stateful heatmap read on intermediate frames                     | apps/stress/src/main.ts:131 (tick)                   |     5 |     2 | medium   |
| D57 | A custom output directory inside the source tree makes a clean tree record as dirty         | apps/stress/src/run.ts:73 (run)                      |     6 |     1 | low      |
| D58 | Clicking Restart after editing a field starts the workload twice                            | apps/stress/src/main.ts:163 (event listeners)        |     6 |     1 | low      |
| D59 | Catch-up rebases playback to a frame it never stepped                                       | apps/stress/src/main.ts:142 (tick)                   |     6 |     1 | low      |
| D60 | Tiling can turn a near-square grid into thin strips                                         | apps/stress/src/paint.ts:10 (tiling)                 |     – |     0 | low      |
| D61 | A killed run on a shared root stays exempt from retention forever                           | apps/stress/src/dirs.ts:45 (active)                  |     9 |     5 | medium   |
| D62 | Canceling Restart can silently discard a committed edit                                     | apps/stress/src/main.ts:175 (edited)                 |     9 |     5 | medium   |
| D63 | The cue desk accepts sizes that can exhaust the tab before playback                         | apps/stress/src/registry.ts:59 (scenarios.cues)      |     9 |     2 | medium   |
| D64 | Recorder completion can hang after the writable side has flushed                            | apps/stress/src/records.ts:22 (createRecorder)       |     9 |     2 | low      |
| D65 | Dense tile views can show background through fully covered areas                            | apps/stress/src/paint.ts:37 (edges)                  |     9 |     2 | low      |
| D66 | Heatmap tiling leaves part of the canvas unpainted                                          | apps/stress/src/paint.ts:58 (fillTiles)              |    10 |     3 | low      |
| D67 | A slow stderr consumer can inflate the heap measured by a long run                          | apps/stress/src/play.ts:89 (play)                    |    10 |     1 | low      |
| D68 | A failed directory claim can prune an existing capture without a new run replacing it       | apps/stress/src/run.ts:50 (run)                      |    11 |     1 | low      |
| D69 | The digest reports the upper middle window as the median instead of the true median         | apps/stress/src/digest.ts:76 (digest)                |    11 |     1 | low      |
| D70 | Concurrent starts can retain a sixth expired run slot                                       | apps/stress/src/dirs.ts:68 (prune)                   |    13 |     1 | low      |
| D71 | Windowed playback can keep capture writes pending for the entire run                        | apps/stress/src/play.ts:78 (play)                    |    13 |     1 | medium   |
| D72 | Browser loop boundaries depend on the display refresh rate                                  | apps/stress/src/main.ts:151 (tick)                   |    13 |     1 | low      |
