# site.src.explainers.Time: saturation

Repeated blind reviews of the area `site.src.explainers.Time` (3 files, 950 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D49 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.23. `skulkr ledger report site.src.explainers.Time` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       10 |  10 |   0 |          – |      – |        – | $0.19 |    $0.02 |     1.7 |
|   2 | codex  |       14 |   8 |       18 |  13 |   5 |       26.4 |    8.4 |    31.9% | $0.30 |    $0.03 |     2.7 |
|   3 | codex  |       12 |   3 |       21 |  11 |   7 |       26.8 |    5.8 |    19.8% | $0.32 |    $0.04 |     2.7 |
|   4 | codex  |        7 |   7 |       28 |  18 |   7 |       45.4 |   17.4 |    34.9% | $0.42 |    $0.04 |     2.3 |
|   5 | codex  |        7 |   4 |       32 |  19 |   9 |       48.0 |   16.0 |    31.4% | $0.46 |    $0.05 |     2.0 |
|   6 | codex  |        8 |   2 |       34 |  18 |   9 |       49.0 |   15.0 |    25.9% | $0.38 |    $0.06 |     1.6 |
|   7 | codex  |        7 |   4 |       38 |  19 |  12 |       50.9 |   12.9 |    24.1% | $0.41 |    $0.07 |     2.3 |
|   8 | codex  |        5 |   1 |       39 |  19 |  11 |       53.4 |   14.4 |    23.6% | $0.38 |    $0.07 |     2.5 |
|   9 | codex  |        6 |   1 |       40 |  19 |  11 |       54.6 |   14.6 |    22.4% | $0.39 |    $0.08 |     2.3 |
|  10 | codex  |        8 |   3 |       43 |  22 |  10 |       64.8 |   21.8 |    25.0% | $0.44 |    $0.09 |     3.1 |
|  11 | codex  |        5 |   5 |       48 |  27 |  10 |       81.1 |   33.1 |    29.6% | $0.25 |    $0.08 |     1.5 |
|  12 | codex  |        5 |   2 |       50 |  26 |  13 |       73.8 |   23.8 |    26.5% | $0.30 |    $0.08 |     1.8 |
|  13 | codex  |        6 |   1 |       51 |  25 |  12 |       75.0 |   24.0 |    24.1% | $0.31 |    $0.09 |     1.9 |
|  14 | codex  |        5 |   0 |       51 |  24 |  12 |       73.3 |   22.3 |    22.1% | $0.34 |    $0.10 |     2.1 |
|  15 | codex  |        5 |   3 |       54 |  27 |  11 |       84.9 |   30.9 |    24.1% | $0.34 |    $0.10 |     2.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       11 |       15.0 |    4.0 |    17.5% |       – |
| all sources | Chao2     |        15 |       54 |       15.0 |   30.9 |    24.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                        | where                                           | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------|-------------------------------------------------|------:|------:|----------|
| D1  | A negative voice seek puts the patch's phase markers outside their plots                                      | site/src/explainers/Patch.tsx:266 (Patch draw)  |     1 |     1 | medium   |
| D2  | Step easing is drawn as continuous motion across its jumps                                                    | site/src/explainers/Patch.tsx:167 (plot)        |     1 |     1 | low      |
| D3  | The puck trails show motion even when the voice has never moved                                               | site/src/explainers/Patch.tsx:275 (Patch draw)  |     1 |     3 | low      |
| D4  | The maximum spring cap is treated as uncapped even though the probe gap can exceed it                         | site/src/explainers/State.tsx:69 (scene)        |     1 |     2 | low      |
| D5  | The two spring readouts overlap on a phone                                                                    | site/src/explainers/State.tsx:195 (State draw)  |     1 |     2 | medium   |
| D6  | The longest catch-up setting can repeat without ever catching up                                              | site/src/explainers/Time.tsx:55 (catching)      |     1 |     2 | medium   |
| D7  | Hiding at the start makes both tab runs discard the hidden interval                                           | site/src/explainers/Time.tsx:261 (hideScene)    |     1 |     3 | medium   |
| D8  | Later hide settings silently shorten the configured interval                                                  | site/src/explainers/Time.tsx:234 (hiddenOf)     |     1 |     3 | medium   |
| D9  | Scrubbing back over the tab return can lose the rebase                                                        | site/src/explainers/Time.tsx:262 (hideScene)    |     1 |     2 | medium   |
| D10 | The tab comparison runs two independent clocks despite promising one                                          | site/src/explainers/Time.tsx:336 (HideTab)      |     1 |     8 | medium   |
| D11 | The three counter readouts overlap on a phone                                                                 | site/src/explainers/Time.tsx:182 (CatchUp draw) |     1 |     1 | medium   |
| D12 | Patch plot markers retain the solo voices' values after a handle seek.                                        | site/src/explainers/Patch.tsx:306 (Patch)       |     2 |     2 | medium   |
| D13 | The Patch easing marker resets at the midpoint where the sampled segment ends.                                | site/src/explainers/Patch.tsx:320 (Patch)       |     2 |     1 | low      |
| D14 | The spring's frozen-status text overlays the steady rail on phones.                                           | site/src/explainers/State.tsx:151 (rails)       |     2 |     1 | low      |
| D15 | A hidden interval starting at zero makes the sweeper label an unstarted sweep as over.                        | site/src/explainers/Time.tsx:298 (sweeper)      |     2 |     1 | low      |
| D16 | The stopwatch's unprobed label overlaps the value chart on phones.                                            | site/src/explainers/Time.tsx:146 (dials)        |     2 |     2 | low      |
| D17 | The hidden status overlaps the run name in the comparison on phones.                                          | site/src/explainers/Time.tsx:302 (sweeper)      |     2 |     1 | low      |
| D18 | The shared explainer transport advances a separate playhead in JavaScript.                                    | site/src/explainers/Patch.tsx:252 (Patch)       |     2 |     4 | medium   |
| D19 | The spring's moving target is missing from the mix.                                                           | site/src/explainers/State.tsx:187 (State)       |     2 |     1 | low      |
| D20 | The jump-start easing chart incorrectly starts at zero.                                                       | site/src/explainers/Patch.tsx:318 (Patch draw)  |     3 |     1 | medium   |
| D21 | Patch's displayed solo plots read from unnamed mixes.                                                         | site/src/explainers/Patch.tsx:107 (scene)       |     3 |     1 | low      |
| D22 | The first sweep's title is clipped at the top of the phone canvas.                                            | site/src/explainers/Time.tsx:289 (sweeper)      |     3 |     1 | low      |
| D23 | Adjacent lamps' voice pips overlap at mobile widths                                                           | site/src/explainers/Mix.tsx:239 (Mix draw)      |     – |     0 | medium   |
| D24 | Late mute settings reverse the run before the voices finish leaving                                           | site/src/explainers/Mix.tsx:176 (scene.events)  |     – |     0 | low      |
| D25 | The patch trail records artificial positions from the focus fade                                              | site/src/explainers/Patch.tsx:312 (Patch)       |     4 |     2 | low      |
| D26 | The step easing plot leaves out the final jump when Jump is set to end                                        | site/src/explainers/Patch.tsx:157 (plot)        |     4 |     5 | medium   |
| D27 | The spring trace draws outside its chart on narrow screens                                                    | site/src/explainers/State.tsx:218 (State)       |     4 |     3 | medium   |
| D28 | HideTab's two runs can disagree about whether the host has a frame                                            | site/src/explainers/Time.tsx:352 (HideTab)      |     4 |     1 | medium   |
| D29 | Hiding at time zero marks the initial synced frame as hidden                                                  | site/src/explainers/Time.tsx:370 (HideTab)      |     4 |     3 | low      |
| D30 | The focus fade can relabel a running sweep as waiting for its first frame                                     | site/src/explainers/Time.tsx:304 (sweeper)      |     4 |     1 | low      |
| D31 | CatchUp's trace has no positive height on a narrow mobile canvas                                              | site/src/explainers/Time.tsx:196 (CatchUp)      |     4 |     3 | medium   |
| D32 | Patch's function markers move off their curves while the focus fade runs                                      | site/src/explainers/Patch.tsx:342 (Patch)       |     5 |     1 | low      |
| D33 | CatchUp drives playback from its own clock before it syncs blits                                              | site/src/explainers/Time.tsx:152 (CatchUp)      |     5 |     2 | medium   |
| D34 | State drives playback from its own clock before it syncs blits                                                | site/src/explainers/State.tsx:177 (State)       |     5 |     2 | medium   |
| D35 | The longest hide setting cuts off the rebased sweep before it finishes                                        | site/src/explainers/Time.tsx:238 (hideDuration) |     5 |     1 | medium   |
| D36 | Puck trails sample once per screen refresh, so they show refresh history instead of the voice's recent motion | site/src/explainers/Patch.tsx:204 (sampleTrail) |     6 |     3 | medium   |
| D37 | Patch plots lose their drawing area on ordinary narrow screens                                                | site/src/explainers/Patch.tsx:338 (Patch draw)  |     6 |     5 | medium   |
| D38 | Configured fades start on the frame that crosses the marker, not at the marker time                           | site/src/explainers/Mix.tsx:184 (scene.events)  |     – |     0 | medium   |
| D39 | The jump-start easing marker shows a jump before the first key has moved                                      | site/src/explainers/Patch.tsx:366 (Patch)       |     7 |     1 | low      |
| D40 | Hide Tab charts overlap the sweeper lanes on narrow screens                                                   | site/src/explainers/Time.tsx:397 (HideTab)      |     7 |     1 | low      |
| D41 | The State trace draws the return step as continuous movement during the unprobed interval                     | site/src/explainers/State.tsx:236 (State)       |     7 |     2 | low      |
| D42 | Hide Tab's Pose declares the sweep always has a value even after the voice has ended                          | site/src/explainers/Time.tsx:223 (Pose)         |     7 |     1 | low      |
| D43 | Patch puck trails vanish for the whole backward half of default playback                                      | site/src/explainers/Patch.tsx:212 (sampleTrail) |     8 |     3 | low      |
| D44 | The spring caption says the target jumps off the scale at settings where the jump stays on the scale          | site/src/explainers/State.tsx:186 (State)       |     9 |     1 | low      |
| D45 | Patch puck trails stay lit after the explainer settles to rest instead of fading out                          | site/src/explainers/Patch.tsx:266 (rail)        |    10 |     1 | low      |
| D46 | The spring display's squash pins large rebounds to the end of the scale, hiding their true size               | site/src/explainers/State.tsx:95 (squash)       |    10 |     1 | low      |
| D47 | Settling the spring view moves the drawn target post away from the spring's actual target                     | site/src/explainers/State.tsx:73 (scene)        |    10 |     1 | low      |
| D48 | Mix contribution bars invert on narrow screens                                                                | site/src/explainers/Mix.tsx:212 (Mix)           |    11 |     1 | low      |
| D49 | Catch-up trace draws the resumed counter as a ramp instead of a jump                                          | site/src/explainers/Time.tsx:215 (CatchUp)      |    11 |     5 | low      |
| D50 | Catch-up caption describes every gridded step as one cell                                                     | site/src/explainers/Time.tsx:165 (CatchUp)      |    11 |     4 | low      |
| D51 | Hide-tab trace spreads the wake-up jump into the hidden interval                                              | site/src/explainers/Time.tsx:347 (run)          |    11 |     3 | low      |
| D52 | State's target trace shows intermediate values the spring never uses                                          | site/src/explainers/State.tsx:242 (State)       |    11 |     4 | low      |
| D53 | Picking a ledger subject rebuilds the mix being inspected                                                     | site/src/explainers/Mix.tsx:200 (Mix)           |    12 |     2 | medium   |
| D54 | Hide-tab caption promises a delay for voices that already finished                                            | site/src/explainers/Time.tsx:369 (HideTab)      |    12 |     1 | low      |
| D55 | The mute caption promises that voices leave at mute time even when they have already finished                 | site/src/explainers/Mix.tsx:199 (Mix)           |    13 |     3 | low      |
| D56 | Reach pips remain visible after their voices have left                                                        | site/src/explainers/Mix.tsx:247 (Mix)           |    15 |     1 | low      |
| D57 | The lower spring rail clips its subject label                                                                 | site/src/explainers/State.tsx:121 (rails)       |    15 |     1 | low      |
| D58 | The catch-up caption promises a jump even when the resumed probe falls in the same grid cell                  | site/src/explainers/Time.tsx:164 (CatchUp)      |    15 |     1 | low      |
