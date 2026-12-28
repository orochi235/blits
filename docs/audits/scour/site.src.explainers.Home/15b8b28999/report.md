# site.src.explainers.Home: saturation

Repeated blind reviews of the area `site.src.explainers.Home` (5 files, 931 lines) at the frozen commit
`15b8b28999`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.18. `skulkr ledger report site.src.explainers.Home` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       13 |  13 |       13 |  13 |   0 |          – |      – |        – | $0.19 |    $0.01 |     1.8 |
|   2 | codex  |       14 |   2 |       15 |   4 |  11 |       15.4 |    0.4 |     2.4% | $0.24 |    $0.03 |     2.3 |
|   3 | codex  |       12 |   3 |       18 |   6 |   3 |       22.0 |    4.0 |    10.3% | $0.25 |    $0.04 |     2.1 |
|   4 | codex  |        7 |   6 |       24 |  12 |   3 |       42.0 |   18.0 |    22.9% | $0.58 |    $0.05 |     2.7 |
|   5 | codex  |        8 |   4 |       28 |  13 |   5 |       41.5 |   13.5 |    20.6% | $0.48 |    $0.06 |     2.8 |
|   6 | codex  |        6 |   0 |       28 |  10 |   5 |       36.3 |    8.3 |    14.1% | $0.44 |    $0.08 |     2.1 |
|   7 | codex  |        7 |   7 |       35 |  17 |   5 |       59.8 |   24.8 |    23.5% | $0.31 |    $0.07 |     2.2 |
|   8 | codex  |       10 |   8 |       43 |  23 |   7 |       76.1 |   33.1 |    27.8% | $0.46 |    $0.07 |     3.3 |
|   9 | codex  |        6 |   0 |       43 |  19 |   9 |       60.8 |   17.8 |    20.7% | $0.36 |    $0.08 |     2.5 |
|  10 | codex  |        7 |   3 |       46 |  20 |  10 |       64.0 |   18.0 |    20.2% | $0.32 |    $0.08 |     2.0 |
|  11 | codex  |        8 |   3 |       49 |  22 |  10 |       71.0 |   22.0 |    20.8% | $0.34 |    $0.08 |     2.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |        11 |       49 |       11.0 |   22.0 |    20.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                        | where                                                                                  | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Toggling Pulse or Wave disconnects the logo from Tint                                                         | site/src/explainers/Home.tsx:76 (scene.attach)                                         |     1 |     3 | medium   |
| D2  | Toggling Pulse or Wave jumps the Tint phase                                                                   | site/src/explainers/Home.tsx:66 (scene)                                                |     1 |     3 | medium   |
| D3  | Adjacent lamps' voice pips overlap at mobile widths                                                           | site/src/explainers/Mix.tsx:239 (Mix draw)                                             |     1 |     3 | medium   |
| D4  | Late mute settings reverse the run before the voices finish leaving                                           | site/src/explainers/Mix.tsx:176 (scene.events)                                         |     1 |     3 | low      |
| D5  | The handover chart creates unnamed mixes                                                                      | site/src/explainers/Role.tsx:46 (curve)                                                |     1 |     3 | low      |
| D6  | The Role plot labels unequal channel results as the same                                                      | site/src/explainers/Role.tsx:200 (Role draw)                                           |     1 |     3 | medium   |
| D7  | The comparison lamp disagrees with the live mix at the same weight                                            | site/src/explainers/Role.tsx:106 (Role draw)                                           |     1 |     3 | medium   |
| D8  | The gate controls allow overlap instead of a hysteresis band                                                  | site/src/explainers/Signal.tsx:18 (config)                                             |     1 |     1 | medium   |
| D9  | Gate guides use a different vertical scale from the signal trace                                              | site/src/explainers/Signal.tsx:76 (Signal draw)                                        |     1 |     3 | medium   |
| D10 | Signal lamps show stale samples after debug-panel seeks                                                       | site/src/explainers/Signal.tsx:107 (Signal draw)                                       |     1 |     2 | medium   |
| D11 | Signal lamp labels are clipped on narrow stages                                                               | site/src/explainers/Signal.tsx:119 (Signal draw)                                       |     1 |     3 | medium   |
| D12 | The fade marker is later than the actual fade                                                                 | site/src/explainers/Voice.tsx:77 (scene.events)                                        |     1 |     2 | low      |
| D13 | Role weight readouts overlap on narrow stages                                                                 | site/src/explainers/Role.tsx:124 (Role draw)                                           |     1 |     3 | medium   |
| D14 | Inverting the gate thresholds silently removes the off threshold.                                             | site/src/explainers/Signal.tsx:49 (scene)                                              |     2 |     1 | medium   |
| D15 | Home clips its Subject label in narrow viewports.                                                             | site/src/explainers/Home.tsx:124 (Home draw)                                           |     2 |     1 | low      |
| D16 | Turning Pulse or Wave off restarts the remaining voices from a new cue.                                       | site/src/explainers/Home.tsx:51 (scene)                                                |     3 |     1 | medium   |
| D17 | Home seeks the logo every frame, driving it on a separate clock.                                              | site/src/explainers/Home.tsx:76 (scene.attach)                                         |     3 |     1 | medium   |
| D18 | Mix starts timed fades before the displayed event time.                                                       | site/src/explainers/Voice.tsx:77 (scene)                                               |     3 |     1 | low      |
| D19 | A negative voice seek puts the patch's phase markers outside their plots                                      | site/src/explainers/Patch.tsx:266 (Patch draw)                                         |     – |     0 | medium   |
| D20 | Step easing is drawn as continuous motion across its jumps                                                    | site/src/explainers/Patch.tsx:167 (plot)                                               |     – |     0 | low      |
| D21 | The puck trails show motion even when the voice has never moved                                               | site/src/explainers/Patch.tsx:275 (Patch draw)                                         |     – |     0 | low      |
| D22 | Patch plot markers retain the solo voices' values after a handle seek.                                        | site/src/explainers/Patch.tsx:306 (Patch)                                              |     – |     0 | medium   |
| D23 | The Patch easing marker resets at the midpoint where the sampled segment ends.                                | site/src/explainers/Patch.tsx:320 (Patch)                                              |     – |     0 | low      |
| D24 | The shared explainer transport advances a separate playhead in JavaScript.                                    | site/src/explainers/Patch.tsx:252 (Patch)                                              |     – |     0 | medium   |
| D25 | The jump-start easing chart incorrectly starts at zero.                                                       | site/src/explainers/Patch.tsx:318 (Patch draw)                                         |     – |     0 | medium   |
| D26 | Patch's displayed solo plots read from unnamed mixes.                                                         | site/src/explainers/Patch.tsx:107 (scene)                                              |     – |     0 | low      |
| D27 | The patch trail records artificial positions from the focus fade                                              | site/src/explainers/Patch.tsx:312 (Patch)                                              |     – |     0 | low      |
| D28 | The step easing plot leaves out the final jump when Jump is set to end                                        | site/src/explainers/Patch.tsx:157 (plot)                                               |     – |     0 | low      |
| D29 | Patch's function markers move off their curves while the focus fade runs                                      | site/src/explainers/Patch.tsx:342 (Patch)                                              |     – |     0 | low      |
| D30 | Puck trails sample once per screen refresh, so they show refresh history instead of the voice's recent motion | site/src/explainers/Patch.tsx:204 (sampleTrail)                                        |     – |     0 | medium   |
| D31 | Patch plots lose their drawing area on ordinary narrow screens                                                | site/src/explainers/Patch.tsx:338 (Patch draw)                                         |     – |     0 | medium   |
| D32 | Scrubbing to before a logo rebuild leaves the logo out of step with the mix                                   | site/src/explainers/Home.tsx:68 (scene.attach)                                         |     4 |     1 | medium   |
| D33 | The color ledger and the swatch composite partial Tint over different backgrounds, so they disagree           | site/src/explainers/Home.tsx:92 (Home)                                                 |     4 |     3 | low      |
| D34 | The Voice graph shows full weight while its dots settle to rest                                               | site/src/explainers/Voice.tsx:125 (Voice draw)                                         |     4 |     3 | low      |
| D35 | Configured fades start on the frame that crosses the marker, not at the marker time                           | site/src/explainers/Mix.tsx:184 (scene.events)                                         |     4 |     2 | medium   |
| D36 | Role's stage annotations overlap the plot on narrow phones                                                    | site/src/explainers/Role.tsx:137 (Role draw)                                           |     4 |     1 | low      |
| D37 | Role's caption promises a flare or dip for Sum, which Sum does not produce                                    | site/src/explainers/Role.tsx:102 (Role)                                                |     4 |     3 | low      |
| D38 | Role builds a new mix and rewrites it on every draw                                                           | site/src/explainers/Role.tsx:108 (Role draw)                                           |     5 |     2 | medium   |
| D39 | On blur, Role settles only one of its two result lamps                                                        | site/src/explainers/Role.tsx:107 (Role draw)                                           |     5 |     2 | medium   |
| D40 | After a backward scrub to a fractional time, Signal still shows the old host level                            | site/src/explainers/Signal.tsx:73 (Signal draw)                                        |     5 |     1 | medium   |
| D41 | Voice's fade marker can appear before the fade call actually happens                                          | site/src/explainers/Voice.tsx:141 (Voice draw)                                         |     5 |     1 | low      |
| D42 | The jump-start easing marker shows a jump before the first key has moved                                      | site/src/explainers/Patch.tsx:366 (Patch)                                              |     – |     0 | low      |
| D43 | Patch puck trails vanish for the whole backward half of default playback                                      | site/src/explainers/Patch.tsx:212 (sampleTrail)                                        |     – |     0 | low      |
| D44 | Patch puck trails stay lit after the explainer settles to rest instead of fading out                          | site/src/explainers/Patch.tsx:266 (rail)                                               |     – |     0 | low      |
| D45 | Patch's puck trails are built outside the engine's sampled motion instead of being read from it               | site/src/explainers/Patch.tsx:201 (trailOf)                                            |     7 |     4 | medium   |
| D46 | The easing marker disagrees with the plotted jump-start curve                                                 | site/src/explainers/Patch.tsx:360 (Patch)                                              |     7 |     5 | low      |
| D47 | Voice requests a fade again on replay although the tape already recorded it                                   | site/src/explainers/Voice.tsx:83 (scene)                                               |     7 |     4 | medium   |
| D48 | Home's tinted swatches disappear before snapping to their untinted color                                      | site/src/explainers/Home.tsx:110 (Home)                                                |     7 |     2 | low      |
| D49 | Role's Multiply comparison plots its live markers outside the chart during settle                             | site/src/explainers/Role.tsx:180 (Role)                                                |     7 |     3 | low      |
| D50 | Voice rewrites the most recent historical weight on its graph while settling                                  | site/src/explainers/Voice.tsx:129 (Voice)                                              |     7 |     2 | low      |
| D51 | Role's caption promises a Multiply flare or Max dip at gains where the curves coincide                        | site/src/explainers/Role.tsx:118 (Role)                                                |     7 |     1 | low      |
| D52 | Patch's puck trails are drawn ahead of the pucks instead of behind them on the return leg                     | site/src/explainers/Patch.tsx:207 (trailOf)                                            |     8 |     1 | medium   |
| D53 | Patch's plot markers stay at full strength while their pucks settle to rest                                   | site/src/explainers/Patch.tsx:340 (Patch)                                              |     8 |     1 | low      |
| D54 | Toggling Pulse or Wave shifts the Tint timeline without shifting Tint itself, so the two disagree             | site/src/explainers/Home.tsx:62 (scene)                                                |     8 |     1 | medium   |
| D55 | After the logo is rebuilt mid-run, a Home edit can detach it from the shared clock                            | site/src/explainers/Home.tsx:68 (scene.attach)                                         |     8 |     1 | medium   |
| D56 | A failed logo rebuild leaves Home's clock published after setup aborts                                        | site/src/explainers/hues.ts:54 (shareLogoClock)                                        |     8 |     1 | low      |
| D57 | The Role handover starts before the scrubber reaches one second                                               | site/src/explainers/Role.tsx:39 (leaving)                                              |     8 |     2 | low      |
| D58 | The Role curve annotation overlaps the halfway label at zero gain                                             | site/src/explainers/Role.tsx:234 (Role)                                                |     8 |     1 | low      |
| D59 | Voice's trace cursor trails the latest sample when the time falls between frame-grid points                   | site/src/explainers/Voice.tsx:156 (Voice)                                              |     8 |     2 | low      |
| D60 | Role's comparison marker follows the selected handover's weight instead of its own handover's weight          | site/src/explainers/Role.tsx:122 (Role)                                                |    10 |     1 | low      |
| D61 | One of the logo's hue changes reaches all five swatches at once                                               | site/src/explainers/Home.tsx:47 (tint)                                                 |    10 |     1 | low      |
| D62 | Seeking the Tint voice leaves the logo turning at the old phase, out of step with Tint                        | site/src/explainers/Home.tsx:68 (scene.attach)                                         |    10 |     2 | low      |
| D63 | A paused Home logo can stay on its old hue during a forward scrub                                             | site/src/explainers/hues.ts:62 (shareLogoClock)                                        |    11 |     1 | medium   |
| D64 | Role's multiply handover changes when the demo settles                                                        | site/src/explainers/Role.tsx:123 (Role)                                                |    11 |     1 | medium   |
| D65 | The panel browser check skips all four explainers                                                             | site/src/explainers/Home.tsx:87 (Home)                                                 |    11 |     1 | low      |
| D66 | The channel number line clips values reachable with the sliders                                               | site/src/explainers/Channel.tsx:96 (Channel)                                           |     – |     0 | medium   |
| D67 | The zero-weight caption gives last a rest value it does not have                                              | site/src/explainers/Channel.tsx:66 (Channel)                                           |     – |     0 | low      |
| D68 | Both explainers advance a host-owned timeline and feed synthetic time to blits                                | site/src/explainers/Channel.tsx:61 (Channel), site/src/explainers/Score.tsx:61 (Score) |     – |     0 | medium   |
| D69 | The Channel ledger drives unnamed mixes on separate transports                                                | site/src/explainers/Channel.tsx:55 (scene)                                             |     – |     0 | medium   |
| D70 | Channel clips lamp labels on phone-width stages                                                               | site/src/explainers/Channel.tsx:82 (Channel)                                           |     – |     0 | medium   |
| D71 | Channel's displayed equation stops balancing when the window loses focus                                      | site/src/explainers/Channel.tsx:69 (Channel)                                           |     – |     0 | medium   |
| D72 | Channel's value rows overlap on phones.                                                                       | site/src/explainers/Channel.tsx:72 (Channel draw)                                      |     – |     0 | low      |
