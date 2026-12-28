# site.src.explainers.Signal: saturation

Repeated blind reviews of the area `site.src.explainers.Signal` (4 files, 324 lines) at the frozen commit
`446934d9c7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.70). The next defect should cost about $0.38. `skulkr ledger report site.src.explainers.Signal` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   3 |        7 |   7 |   0 |          – |      – |        – | $0.18 |    $0.03 |     1.4 |
|   2 | codex  |        8 |   1 |       10 |   6 |   4 |       12.3 |    2.3 |    18.4% | $0.21 |    $0.04 |     1.6 |
|   3 | codex  |       11 |   2 |       13 |   6 |   3 |       17.0 |    4.0 |    16.7% | $0.23 |    $0.05 |     1.5 |
|   4 | codex  |        9 |   4 |       18 |  10 |   4 |       27.4 |    9.4 |    26.3% | $0.51 |    $0.06 |     2.4 |
|   5 | codex  |        7 |   0 |       18 |   7 |   6 |       21.3 |    3.3 |    14.4% | $0.48 |    $0.09 |     2.2 |
|   6 | codex  |        2 |   2 |       20 |   9 |   6 |       25.6 |    5.6 |    19.7% | $0.31 |    $0.10 |     2.0 |
|   7 | codex  |        2 |   1 |       21 |   8 |   8 |       24.4 |    3.4 |    15.4% | $0.27 |    $0.10 |     1.5 |
|   8 | codex  |        2 |   0 |       21 |   8 |   6 |       25.7 |    4.7 |    16.1% | $0.26 |    $0.12 |     1.6 |
|   9 | codex  |        1 |   0 |       21 |   7 |   7 |       24.1 |    3.1 |    13.3% | $0.27 |    $0.13 |     1.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |        3 |        3.0 |    0.0 |     0.0% |       – |
| all sources | Chao2     |        12 |       25 |        9.0 |    4.9 |    10.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                     | where                                                                                  | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | The channel number line clips values reachable with the sliders                                            | site/src/explainers/Channel.tsx:96 (Channel)                                           |     1 |     3 | medium   |
| D2  | The zero-weight caption gives last a rest value it does not have                                           | site/src/explainers/Channel.tsx:66 (Channel)                                           |     1 |     2 | low      |
| D3  | The cut starts on the previous frame instead of at the selected mix time                                   | site/src/explainers/Score.tsx:54 (scene)                                               |     1 |     2 | medium   |
| D4  | Cutting line 2 leaves its backing chord on its original schedule                                           | site/src/explainers/Score.tsx:73 (Score)                                               |     1 |     3 | medium   |
| D5  | Both explainers advance a host-owned timeline and feed synthetic time to blits                             | site/src/explainers/Channel.tsx:61 (Channel), site/src/explainers/Score.tsx:61 (Score) |     2 |     3 | medium   |
| D6  | The Channel ledger drives unnamed mixes on separate transports                                             | site/src/explainers/Channel.tsx:55 (scene)                                             |     – |     0 | medium   |
| D7  | Channel clips lamp labels on phone-width stages                                                            | site/src/explainers/Channel.tsx:82 (Channel)                                           |     1 |     3 | medium   |
| D8  | Score offers cut times long after line 2 has finished                                                      | site/src/explainers/Score.tsx:38 (config)                                              |     – |     0 | low      |
| D9  | Pausing Score leaves notes playing                                                                         | site/src/explainers/Score.tsx:50 (scene)                                               |     – |     0 | medium   |
| D10 | Score clips lyrics at the edge of narrow canvases                                                          | site/src/explainers/Score.tsx:77 (Score)                                               |     3 |     1 | medium   |
| D11 | Score animates the bouncing ball in its frame draw callback                                                | site/src/explainers/Score.tsx:76 (Score)                                               |     2 |     3 | medium   |
| D12 | Score's duration omits the fades between anchored lines                                                    | site/src/explainers/Score.tsx:64 (Score)                                               |     – |     0 | low      |
| D13 | Channel's displayed equation stops balancing when the window loses focus                                   | site/src/explainers/Channel.tsx:69 (Channel)                                           |     2 |     1 | medium   |
| D14 | The gate controls allow overlap instead of a hysteresis band                                               | site/src/explainers/Signal.tsx:18 (config)                                             |     – |     0 | medium   |
| D15 | Gate guides use a different vertical scale from the signal trace                                           | site/src/explainers/Signal.tsx:76 (Signal draw)                                        |     – |     0 | medium   |
| D16 | Signal lamps show stale samples after debug-panel seeks                                                    | site/src/explainers/Signal.tsx:107 (Signal draw)                                       |     – |     0 | medium   |
| D17 | Signal lamp labels are clipped on narrow stages                                                            | site/src/explainers/Signal.tsx:119 (Signal draw)                                       |     – |     0 | medium   |
| D18 | Inverting the gate thresholds silently removes the off threshold.                                          | site/src/explainers/Signal.tsx:49 (scene)                                              |     – |     0 | medium   |
| D19 | Signal drives its waveform from the explainer playhead instead of the mix clock.                           | site/src/explainers/Signal.tsx:54 (scene)                                              |     1 |     5 | medium   |
| D20 | Signal's threshold labels overlap at the nearest allowed settings.                                         | site/src/explainers/Signal.tsx:97 (Signal)                                             |     1 |     3 | medium   |
| D21 | A forward debug-panel seek can make Signal display a level the host never wrote.                           | site/src/explainers/Signal.tsx:57 (scene)                                              |     1 |     1 | medium   |
| D22 | Signal's trace and lamps disagree during the focus fade.                                                   | site/src/explainers/Signal.tsx:80 (Signal)                                             |     2 |     2 | medium   |
| D23 | Channel's value rows overlap on phones.                                                                    | site/src/explainers/Channel.tsx:72 (Channel draw)                                      |     3 |     1 | low      |
| D24 | Signal paints over the input trace when slew is disabled.                                                  | site/src/explainers/Signal.tsx:106 (Signal draw)                                       |     3 |     1 | low      |
| D25 | After a backward scrub to a fractional time, Signal still shows the old host level                         | site/src/explainers/Signal.tsx:73 (Signal draw)                                        |     4 |     2 | medium   |
| D26 | The Score cut slider's range stops one step short and excludes a valid final cut                           | site/src/explainers/Score.tsx:25 (lastCut)                                             |     4 |     1 | low      |
| D27 | After an early cut, Score keeps running its full length over an empty stage                                | site/src/explainers/Score.tsx:65 (Score)                                               |     4 |     2 | medium   |
| D28 | The Score controls allow a cut that starts the second chorus before the count-in                           | site/src/explainers/Score.tsx:38 (controls)                                            |     4 |     2 | medium   |
| D29 | Score clips the lead's bouncing ball on common phone widths                                                | site/src/explainers/Score.tsx:66 (Score)                                               |     4 |     1 | medium   |
| D30 | Signal clips its newest live sample, so a settled lamp can disagree with the trace                         | site/src/explainers/Signal.tsx:68 (Signal)                                             |     6 |     3 | medium   |
| D31 | A delayed browser frame makes the live Score cut land later than its preview and duration                  | site/src/explainers/Score.tsx:58 (scene)                                               |     6 |     3 | medium   |
| D32 | Signal leaves the trace at full strength while the lamps settle, so the two disagree during the focus fade | site/src/explainers/Signal.tsx:35 (Signal)                                             |     7 |     2 | medium   |
