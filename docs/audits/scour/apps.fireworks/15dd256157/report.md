# apps.fireworks: saturation

Repeated blind reviews of the area `apps.fireworks` (7 files, 742 lines) at the frozen commit
`15dd256157`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.29, or 40 occasions have run.
Stopped: D1 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.19. `skulkr scour report apps.fireworks` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.21 |    $0.02 |     1.3 |
|   2 | codex  |       10 |   2 |       13 |   5 |   8 |       13.8 |    0.8 |     5.7% | $0.22 |    $0.03 |     1.7 |
|   3 | codex  |       10 |   0 |       13 |   1 |   6 |       13.1 |    0.1 |     0.5% | $0.17 |    $0.05 |     1.4 |
|   4 | codex  |       13 |   3 |       16 |   4 |   1 |       18.3 |    2.3 |     7.8% | $0.17 |    $0.05 |     1.7 |
|   5 | codex  |       13 |   2 |       18 |   5 |   1 |       22.0 |    4.0 |     8.0% | $0.24 |    $0.06 |     2.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       18 |       22.0 |    4.0 |     8.0% |       – |
| all sources | Chao2     |         5 |       18 |        5.0 |    4.0 |     8.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                     | where                                                    | first | codex | severity |
|-----|----------------------------------------------------------------------------|----------------------------------------------------------|------:|------:|----------|
| D1  | Controls are clipped on narrow phones                                      | apps/fireworks/src/app.css:65 (.controls)                |     1 |     5 | medium   |
| D2  | The firework particles keep their future state after a backward seek       | apps/fireworks/src/sky.ts:102 (render)                   |     1 |     5 | medium   |
| D3  | The demo keeps running when its window loses focus                         | apps/fireworks/src/main.ts:113 (frame)                   |     1 |     4 | medium   |
| D4  | A fast frame advances the mix farther than it ages the sparks              | apps/fireworks/src/frame.ts:18 (createFrame)             |     1 |     5 | medium   |
| D5  | Auto launch can skip a whole pass's beat                                   | apps/fireworks/src/show.ts:98 (pace)                     |     1 |     5 | medium   |
| D6  | Booked bangs and crackles survive seeks and timing changes                 | apps/fireworks/src/main.ts:56 (driveSound take callback) |     1 |     5 | medium   |
| D7  | Silent blooms can exhaust the whistle pool                                 | apps/fireworks/src/launch.ts:91 (tend)                   |     1 |     4 | medium   |
| D8  | The speed slider tracks its ramp on a separate clock                       | apps/fireworks/src/main.ts:93 (rate input callback)      |     1 |     4 | medium   |
| D9  | Speed changes made before starting the show are ignored                    | apps/fireworks/src/main.ts:92 (rate input callback)      |     1 |     3 | medium   |
| D10 | Removing a rising shell can leave its whistle sounding                     | apps/fireworks/src/launch.ts:51 (silence)                |     1 |     3 | medium   |
| D11 | The speed slider cannot show a paused or reverse mix rate                  | apps/fireworks/src/main.ts:99 (showRate)                 |     1 |     4 | low      |
| D12 | The demo discards visible playback time when a frame stalls.               | apps/fireworks/src/frame.ts:13 (createFrame)             |     2 |     3 | medium   |
| D13 | Overlapping bangs can overload the audio output.                           | apps/fireworks/src/sound.ts:81 (createSounds)            |     2 |     1 | medium   |
| D14 | An old launch timestamp delays a replacement beat after the tape branches. | apps/fireworks/src/launch.ts:77 (pace)                   |     4 |     1 | medium   |
| D15 | Expiring a flight during replay can cut off future cues.                   | apps/fireworks/src/launch.ts:100 (tend)                  |     4 |     1 | medium   |
| D16 | The burst pool keeps peak-sized audio graphs for the entire show.          | apps/fireworks/src/sound.ts:89 (burstFor)                |     4 |     2 | medium   |
| D17 | Branching before a shell's launch leaves its flight and whistle active.    | apps/fireworks/src/launch.ts:91 (createLauncher.tend)    |     5 |     1 | medium   |
| D18 | Stepping the mix while paused leaves existing particles frozen.            | apps/fireworks/src/frame.ts:15 (createFrame)             |     5 |     1 | medium   |
