# site.src.explainers.Home: saturation

Repeated blind reviews of the area `site.src.explainers.Home` (6 files, 931 lines) at the frozen commit
`15b8b28999`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (10.3%). The next defect should cost about $0.15. `skulkr scour report site.src.explainers.Home` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       13 |  13 |       13 |  13 |   0 |          – |      – |        – | $0.19 |    $0.01 |     1.8 |
|   2 | codex  |       14 |   2 |       15 |   4 |  11 |       15.4 |    0.4 |     2.4% | $0.24 |    $0.03 |     2.3 |
|   3 | codex  |       12 |   3 |       18 |   6 |   3 |       22.0 |    4.0 |    10.3% | $0.25 |    $0.04 |     2.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       18 |       22.0 |    4.0 |    10.3% |       – |
| all sources | Chao2     |         3 |       18 |        3.0 |    4.0 |    10.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                  | where                                            | first | codex | severity |
|-----|-------------------------------------------------------------------------|--------------------------------------------------|------:|------:|----------|
| D1  | Toggling Pulse or Wave disconnects the logo from Tint                   | site/src/explainers/Home.tsx:76 (scene.attach)   |     1 |     3 | medium   |
| D2  | Toggling Pulse or Wave jumps the Tint phase                             | site/src/explainers/Home.tsx:66 (scene)          |     1 |     3 | medium   |
| D3  | Adjacent lamps' voice pips overlap at mobile widths                     | site/src/explainers/Mix.tsx:239 (Mix draw)       |     1 |     3 | medium   |
| D4  | Late mute settings reverse the run before the voices finish leaving     | site/src/explainers/Mix.tsx:176 (scene.events)   |     1 |     2 | low      |
| D5  | The handover chart creates unnamed mixes                                | site/src/explainers/Role.tsx:46 (curve)          |     1 |     3 | low      |
| D6  | The Role plot labels unequal channel results as the same                | site/src/explainers/Role.tsx:200 (Role draw)     |     1 |     3 | medium   |
| D7  | The comparison lamp disagrees with the live mix at the same weight      | site/src/explainers/Role.tsx:106 (Role draw)     |     1 |     3 | low      |
| D8  | The gate controls allow overlap instead of a hysteresis band            | site/src/explainers/Signal.tsx:18 (config)       |     1 |     1 | medium   |
| D9  | Gate guides use a different vertical scale from the signal trace        | site/src/explainers/Signal.tsx:76 (Signal draw)  |     1 |     3 | medium   |
| D10 | Signal lamps show stale samples after debug-panel seeks                 | site/src/explainers/Signal.tsx:107 (Signal draw) |     1 |     2 | medium   |
| D11 | Signal lamp labels are clipped on narrow stages                         | site/src/explainers/Signal.tsx:119 (Signal draw) |     1 |     3 | medium   |
| D12 | The fade marker is later than the actual fade                           | site/src/explainers/Voice.tsx:77 (scene.events)  |     1 |     2 | low      |
| D13 | Role weight readouts overlap on narrow stages                           | site/src/explainers/Role.tsx:124 (Role draw)     |     1 |     3 | medium   |
| D14 | Inverting the gate thresholds silently removes the off threshold.       | site/src/explainers/Signal.tsx:49 (scene)        |     2 |     1 | medium   |
| D15 | Home clips its Subject label in narrow viewports.                       | site/src/explainers/Home.tsx:124 (Home draw)     |     2 |     1 | low      |
| D16 | Turning Pulse or Wave off restarts the remaining voices from a new cue. | site/src/explainers/Home.tsx:51 (scene)          |     3 |     1 | medium   |
| D17 | Home seeks the logo every frame, driving it on a separate clock.        | site/src/explainers/Home.tsx:76 (scene.attach)   |     3 |     1 | medium   |
| D18 | Mix starts timed fades before the displayed event time.                 | site/src/explainers/Voice.tsx:77 (scene)         |     3 |     1 | low      |
