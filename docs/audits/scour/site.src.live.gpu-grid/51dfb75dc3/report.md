# site.src.live.gpu-grid: saturation

Repeated blind reviews of the area `site.src.live.gpu-grid` (3 files, 340 lines) at the frozen commit
`51dfb75dc3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (19.0%). The next defect should cost about $0.10. `skulkr scour report site.src.live.gpu-grid` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.22 |    $0.02 |     2.0 |
|   2 | codex  |       10 |   4 |       14 |   7 |   7 |       15.8 |    1.8 |    11.1% | $0.18 |    $0.03 |     1.6 |
|   3 | codex  |        8 |   1 |       15 |   7 |   2 |       23.2 |    8.2 |    18.8% | $0.19 |    $0.04 |     2.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       15 |       25.2 |   10.2 |    19.0% |       – |
| all sources | Chao2     |         6 |       15 |        3.0 |   10.2 |    19.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                           | where                                           | first | codex | severity |
|-----|----------------------------------------------------------------------------------|-------------------------------------------------|------:|------:|----------|
| D1  | A lost WebGPU device stays cached for the life of the page                       | site/src/live/gpu-grid.ts:24 (gpuDevice)        |     – |     0 | medium   |
| D2  | Destroying a grid leaves its canvas presentation configured                      | site/src/live/gpu-grid.ts:211 (gpuGrid.destroy) |     – |     0 | low      |
| D3  | CPU fallback drops samples returned by probes that produce a fresh pose          | site/src/live/gpu-grid.ts:233 (probed)          |     – |     0 | low      |
| D4  | Stack shader locals can shadow the color variable that should receive the result | site/src/live/gpu-grid.ts:248 (layStack)        |     – |     0 | low      |
| D5  | Generated channel readers can read components from the next cell                 | site/src/live/gpu-grid.ts:120 (gpuGrid)         |     – |     0 | low      |
| D6  | Chained GPU blends skip the byte rounding between CPU compositing stages         | site/src/live/gpu-grid.ts:254 (layStack)        |     – |     0 | low      |
| D7  | Grid initialization throws when the canvas cannot provide a WebGPU context       | site/src/live/gpu-grid.ts:101 (gpuGrid)         |     1 |     3 | low      |
| D8  | A grid with eight channels exceeds the default WebGPU storage-binding limit      | site/src/live/gpu-grid.ts:147 (gpuGrid)         |     – |     0 | low      |
| D9  | An active GPU demo cannot recover when its device is lost.                       | site/src/live/gpu-grid.ts:178 (gpuGrid.draw)    |     1 |     3 | medium   |
| D10 | A failed GPU device request prevents further attempts for the rest of the page.  | site/src/live/gpu-grid.ts:34 (gpuDevice)        |     1 |     3 | low      |
| D11 | Fake clock leaves the document timeline overridden after undo                    | site/src/live/test-clock.ts:18 (fakeClock)      |     1 |     3 | medium   |
| D12 | A scalar probe writes into the wrong cell when the output reserves multiple axes | site/src/live/gpu-grid.ts:249 (probed)          |     1 |     2 | low      |
| D13 | Handoff copies the first subject's effective weight to every subject             | site/src/live/handoff.ts:15 (handoff)           |     1 |     3 | medium   |
| D14 | Handoff resets the outgoing voice's playback rate                                | site/src/live/handoff.ts:28 (handoff)           |     1 |     3 | low      |
| D15 | An invalid handoff duration can silence the outgoing scene before throwing       | site/src/live/handoff.ts:22 (handoff)           |     1 |     1 | low      |
| D16 | Re-cuing an outgoing scene moves it above intervening layers                     | site/src/live/handoff.ts:27 (handoff)           |     1 |     1 | medium   |
| D17 | An outgoing stateful patch loses its accumulated state at handoff                | site/src/live/handoff.ts:28 (handoff)           |     1 |     1 | low      |
| D18 | Repeated teardown of an old grid can unconfigure its successor's canvas.         | site/src/live/gpu-grid.ts:223 (gpuGrid.destroy) |     2 |     1 | low      |
| D19 | Handoff applies the first subject's membership to every subject.                 | site/src/live/handoff.ts:15 (handoff)           |     2 |     1 | medium   |
| D20 | Rapid handoffs accumulate outgoing voices.                                       | site/src/live/handoff.ts:27 (handoff)           |     2 |     1 | medium   |
| D21 | Fake clock teardown removes fixtures it did not create.                          | site/src/live/test-clock.ts:29 (fakeClock)      |     2 |     2 | low      |
| D22 | A channel name containing a hyphen creates an invalid shader                     | site/src/live/gpu-grid.ts:130 (gpuGrid)         |     3 |     1 | low      |
