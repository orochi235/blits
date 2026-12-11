# site.src.live.demo: saturation

Repeated blind reviews of the area `site.src.live.demo` (5 files, 520 lines) at the frozen commit
`3e9260fb70`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Stopped: D30 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.30. `skulkr scour report site.src.live.demo` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   3 |        4 |   4 |   0 |          – |      – |        – | $0.27 |    $0.07 |     2.4 |
|   2 | codex  |        6 |   1 |        7 |   4 |   3 |        8.3 |    1.3 |    16.0% | $0.33 |    $0.09 |     2.6 |
|   3 | codex  |        3 |   2 |        9 |   6 |   2 |       15.0 |    6.0 |    34.6% | $0.38 |    $0.11 |     3.3 |
|   4 | codex  |        5 |   4 |       14 |  11 |   2 |       36.7 |   22.7 |    54.5% | $0.46 |    $0.10 |     7.4 |
|   5 | codex  |        5 |   2 |       16 |  11 |   3 |       32.1 |   16.1 |    42.1% | $0.45 |    $0.12 |     2.4 |
|   6 | codex  |        5 |   0 |       16 |   7 |   6 |       19.4 |    3.4 |    18.6% | $0.40 |    $0.14 |     1.9 |
|   7 | codex  |        5 |   1 |       18 |   9 |   4 |       26.7 |    8.7 |    23.8% | $0.40 |    $0.15 |     2.1 |
|   8 | codex  |        5 |   1 |       19 |   9 |   5 |       26.1 |    7.1 |    20.4% | $0.48 |    $0.17 |     2.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       12 |       16.8 |    4.8 |    19.2% |       – |
| all sources | Chao2     |        11 |       20 |        8.0 |   11.4 |    22.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                        | where                                           | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------|-------------------------------------------------|------:|------:|----------|
| D1  | The scrubber jumps from its rightmost value to its leftmost value while paused                                | site/src/live/play.ts:60 (scrubbed)             |     4 |     2 | low      |
| D2  | A failed demo setup leaves its registered work running                                                        | site/src/live/demo.ts:59 (demo)                 |     2 |     1 | medium   |
| D3  | One throwing demo disposer prevents the rest from running                                                     | site/src/live/demo.ts:61 (demo)                 |     – |     0 | medium   |
| D4  | Play discards the speed the clock had before pause                                                            | site/src/live/play.ts:26 (playPause)            |     – |     0 | low      |
| D5  | Stopping a demo leaves its startup failure message mounted.                                                   | site/src/live/demo.ts:77 (demo)                 |     – |     0 | low      |
| D6  | The play button can restore a stale speed after a debug-panel pause.                                          | site/src/live/play.ts:25 (toggle)               |     7 |     2 | medium   |
| D7  | Composing demo options with a transport can throw on inherited history.                                       | site/src/live/demo.ts:40 (demo)                 |     – |     0 | low      |
| D8  | A lost WebGPU device stays cached for the life of the page                                                    | site/src/live/gpu-grid.ts:24 (gpuDevice)        |     – |     0 | medium   |
| D9  | Destroying a grid leaves its canvas presentation configured                                                   | site/src/live/gpu-grid.ts:211 (gpuGrid.destroy) |     – |     0 | low      |
| D10 | CPU fallback drops samples returned by probes that produce a fresh pose                                       | site/src/live/gpu-grid.ts:233 (probed)          |     – |     0 | low      |
| D11 | Stack shader locals can shadow the color variable that should receive the result                              | site/src/live/gpu-grid.ts:248 (layStack)        |     – |     0 | low      |
| D12 | Generated channel readers can read components from the next cell                                              | site/src/live/gpu-grid.ts:120 (gpuGrid)         |     – |     0 | low      |
| D13 | Chained GPU blends skip the byte rounding between CPU compositing stages                                      | site/src/live/gpu-grid.ts:254 (layStack)        |     – |     0 | low      |
| D14 | Grid initialization throws when the canvas cannot provide a WebGPU context                                    | site/src/live/gpu-grid.ts:101 (gpuGrid)         |     1 |     2 | medium   |
| D15 | A grid with eight channels exceeds the default WebGPU storage-binding limit                                   | site/src/live/gpu-grid.ts:147 (gpuGrid)         |     2 |     1 | medium   |
| D16 | An active GPU demo cannot recover when its device is lost.                                                    | site/src/live/gpu-grid.ts:178 (gpuGrid.draw)    |     – |     0 | medium   |
| D17 | A failed GPU device request prevents further attempts for the rest of the page.                               | site/src/live/gpu-grid.ts:34 (gpuDevice)        |     – |     0 | low      |
| D18 | A scalar probe writes into the wrong cell when the output reserves multiple axes                              | site/src/live/gpu-grid.ts:249 (probed)          |     – |     0 | low      |
| D19 | Repeated teardown of an old grid can unconfigure its successor's canvas.                                      | site/src/live/gpu-grid.ts:223 (gpuGrid.destroy) |     – |     0 | low      |
| D20 | A channel name containing a hyphen creates an invalid shader                                                  | site/src/live/gpu-grid.ts:130 (gpuGrid)         |     – |     0 | low      |
| D21 | Successful WebGPU recovery leaves the live stage marked failed                                                | site/src/live/gpu-demo.ts:39 (gpuDemo)          |     1 |     3 | medium   |
| D22 | layStack's documented channel name fails for an aliased channel                                               | site/src/live/gpu-grid.ts:281 (layStack)        |     1 |     2 | low      |
| D23 | A delayed ready call can start a GPU demo after its stage stops                                               | site/src/live/gpu-demo.ts:30 (gpuDemo)          |     1 |     3 | medium   |
| D24 | Reusing mix options can override the new mix's name.                                                          | site/src/live/demo.ts:44 (demo, options)        |     2 |     1 | low      |
| D25 | A first-frame draw failure leaves the demo mounted without a running frame loop.                              | site/src/live/demo.ts:54 (demo)                 |     3 |     1 | medium   |
| D26 | Deferred renderer startup failure leaves the outer demo scope active.                                         | site/src/live/gpu-demo.ts:44 (gpuDemo)          |     3 |     1 | low      |
| D27 | When a demo fails, it removes content that belongs to the host element                                        | site/src/live/demo.ts:78 (demo)                 |     – |     0 | medium   |
| D28 | Work a demo registers during or after teardown is never disposed and leaks                                    | site/src/live/demo.ts:54 (demo)                 |     4 |     4 | medium   |
| D29 | If the controls scope fails, a GPU renderer that already started keeps running                                | site/src/live/gpu-demo.ts:34 (gpuDemo)          |     4 |     2 | medium   |
| D30 | GPU grid validation failures skip the demo's failure report                                                   | site/src/live/gpu-grid.ts:170 (gpuGrid)         |     4 |     5 | medium   |
| D31 | The failure notice can appear without being announced to screen readers                                       | site/src/live/failure.ts:6 (failDemo)           |     4 |     1 | low      |
| D32 | A frame failure in an already-running demo is reported as a failure to start                                  | site/src/live/failure.ts:7 (failDemo)           |     5 |     4 | low      |
| D33 | Dragging the threshold-wipe slider while the outer demo is paused does not redraw, so the picture stays stale | site/src/live/play.ts:65 (scrubbed)             |     5 |     1 | medium   |
| D34 | A rejected asynchronous demo setup is not handled, so the demo is not stopped or torn down                    | site/src/live/demo.ts:99 (demo)                 |     7 |     1 | medium   |
| D35 | Repeated immediate device loss keeps remounting the demo indefinitely, with no retry limit                    | site/src/live/gpu-demo.ts:43 (gpuDemo)          |     8 |     1 | low      |
