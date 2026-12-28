# tone: saturation

Repeated blind reviews of the area `tone` (8 files, 453 lines) at the frozen commit
`15b8b28999`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D35 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.18. `skulkr ledger report tone` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        9 |   9 |        9 |   9 |   0 |          – |      – |        – | $0.16 |    $0.02 |     1.2 |
|   2 | codex  |       13 |   5 |       14 |   6 |   8 |       15.1 |    1.1 |     7.4% | $0.20 |    $0.03 |     1.9 |
|   3 | codex  |       12 |   3 |       17 |   7 |   3 |       22.4 |    5.4 |    14.4% | $0.16 |    $0.03 |     1.5 |
|   4 | codex  |        7 |   7 |       24 |  14 |   3 |       48.5 |   24.5 |    29.9% | $0.48 |    $0.04 |     2.9 |
|   5 | codex  |        8 |   5 |       29 |  16 |   6 |       46.1 |   17.1 |    27.5% | $0.44 |    $0.05 |     2.8 |
|   6 | codex  |        6 |   3 |       32 |  19 |   4 |       69.6 |   37.6 |    32.5% | $0.38 |    $0.06 |     2.5 |
|   7 | codex  |        5 |   1 |       33 |  19 |   4 |       71.7 |   38.7 |    30.6% | $0.39 |    $0.07 |     2.1 |
|   8 | codex  |        6 |   1 |       34 |  17 |   7 |       52.1 |   18.1 |    23.8% | $0.38 |    $0.08 |     2.0 |
|   9 | codex  |        4 |   4 |       38 |  21 |   7 |       66.0 |   28.0 |    28.5% | $0.28 |    $0.08 |     2.3 |
|  10 | codex  |        9 |   5 |       43 |  22 |  11 |       62.8 |   19.8 |    25.7% | $0.35 |    $0.08 |     2.8 |
|  11 | codex  |        7 |   0 |       43 |  19 |  10 |       59.4 |   16.4 |    20.5% | $0.29 |    $0.08 |     1.9 |
|  12 | codex  |        9 |   4 |       47 |  23 |   8 |       77.3 |   30.3 |    23.3% | $0.34 |    $0.08 |     2.6 |
|  13 | codex  |        5 |   1 |       48 |  23 |   9 |       75.1 |   27.1 |    22.0% | $0.28 |    $0.09 |     1.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       14 |       21.2 |    7.2 |    15.1% |       – |
| all sources | Chao2     |        13 |       48 |       13.0 |   27.1 |    22.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                       | where                                                                | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------|------:|------:|----------|
| D1  | A driver created after the first sync cancels automation at NaN                                                                              | packages/tone/src/drive.ts:174 (write)                               |     1 |     3 | medium   |
| D2  | An explicitly undefined optional target throws on write                                                                                      | packages/tone/src/drive.ts:156 (attach)                              |     1 |     3 | medium   |
| D3  | A throwing cancellation callback leaves the driver and booker partly attached                                                                | packages/tone/src/drive.ts:239 (cancel)                              |     1 |     3 | medium   |
| D4  | A hold can skip an exact automation point                                                                                                    | packages/tone/src/held.ts:20 (hold)                                  |     1 |     3 | low      |
| D5  | A rate ramp makes the audio sampling grid much coarser than requested                                                                        | packages/tone/src/drive.ts:188 (write)                               |     1 |     3 | medium   |
| D6  | A numeric channel ramps across a stretch where it has no value                                                                               | packages/tone/src/drive.ts:202 (write)                               |     1 |     1 | medium   |
| D7  | Tag and score filters leave unselected voices audible through parameter automation                                                           | packages/tone/src/drive.ts:187 (write)                               |     1 |     2 | medium   |
| D8  | Sound factories allocate nodes before rejecting a missing kit or cancelled driver                                                            | packages/tone/src/drive.ts:147 (synth, polySynth, oscillator, noise) |     1 |     3 | medium   |
| D9  | Copying a PolySynth subclass returns a base PolySynth                                                                                        | packages/tone/src/sound.ts:96 (remake)                               |     1 |     3 | medium   |
| D10 | Dropping an old sound can restore its stale base over a newer sound's base                                                                   | packages/tone/src/sound.ts:72 (wire, sound.drop)                     |     2 |     1 | low      |
| D11 | A failed parameter reset leaves a dropped sound's voices alive                                                                               | packages/tone/src/sound.ts:74 (wire, sound.drop)                     |     2 |     2 | medium   |
| D12 | A linear volume cue produces a nonlinear ramp in decibels                                                                                    | packages/tone/src/drive.ts:232 (drive, write)                        |     2 |     1 | medium   |
| D13 | A throwing target can strand a detached node                                                                                                 | packages/tone/src/drive.ts:164 (drive, detach)                       |     2 |     2 | medium   |
| D14 | Short eased curves exceed the stated ramp error bound                                                                                        | packages/tone/src/lines.ts:28 (lines, split)                         |     2 |     1 | medium   |
| D15 | A rate reversal inside the lookahead can erase the forward part of the curve.                                                                | packages/tone/src/drive.ts:185 (write)                               |     3 |     1 | medium   |
| D16 | Copying after driver cancellation constructs an unreachable Tone node.                                                                       | packages/tone/src/sound.ts:60 (copy)                                 |     3 |     1 | low      |
| D17 | A delayed write uses the audio time captured during sync.                                                                                    | packages/tone/src/drive.ts:171 (write)                               |     3 |     1 | medium   |
| D18 | Writing a new curve can replace the ramp that leads into it                                                                                  | packages/tone/src/drive.ts:269 (drive.write)                         |     4 |     1 | medium   |
| D19 | The ramp fitter can flatten an entire sine modulation                                                                                        | packages/tone/src/lines.ts:7 (lines)                                 |     4 |     4 | medium   |
| D20 | Decibel subdivision measures a sine's size at its zero crossings, so it undersubdivides                                                      | packages/tone/src/drive.ts:252 (drive.write)                         |     4 |     1 | medium   |
| D21 | Copying a loaded Tone.Player produces an unloaded player                                                                                     | packages/tone/src/sound.ts:130 (remake)                              |     4 |     1 | medium   |
| D22 | A sound copy can be created on the wrong audio context                                                                                       | packages/tone/src/sound.ts:130 (remake)                              |     4 |     3 | medium   |
| D23 | Keeping a dropped Tone node alive also keeps its driver and mix alive                                                                        | packages/tone/src/sound.ts:37 (latest)                               |     4 |     5 | medium   |
| D24 | Driver cancellation can erase a replacement sound's automation                                                                               | packages/tone/src/drive.ts:280 (drive.cancel)                        |     4 |     2 | low      |
| D25 | A decibel sine sweep can make one write schedule millions of ramps                                                                           | packages/tone/src/drive.ts:252 (write)                               |     5 |     2 | high     |
| D26 | Factory methods can put a Sound into a mix whose subject type excludes it                                                                    | packages/tone/src/sound.ts:114 (wire)                                |     5 |     1 | medium   |
| D27 | A sound cue accepts a target predicate that every bound cue rejects                                                                          | packages/tone/src/sound.ts:11 (Sound.cue)                            |     5 |     1 | low      |
| D28 | After resuming from pause, a curve can be sampled too coarsely on the audio clock                                                            | packages/tone/src/drive.ts:215 (write)                               |     5 |     1 | medium   |
| D29 | Detaching one subject can cancel another subject's automation                                                                                | packages/tone/src/drive.ts:166 (attach)                              |     5 |     1 | medium   |
| D30 | A native AudioParam ramps through a value jump at the start of a write instead of stepping                                                   | packages/tone/src/drive.ts:269 (write)                               |     6 |     2 | medium   |
| D31 | Decibel units trigger gain-space subdivision even when Tone unit conversion is disabled                                                      | packages/tone/src/drive.ts:222 (write)                               |     6 |     1 | low      |
| D32 | Copy assumes every wired Tone subclass's constructor accepts a settings object, so subclasses with other constructor signatures copy wrongly | packages/tone/src/sound.ts:130 (remake)                              |     6 |     2 | low      |
| D33 | Detaching a native AudioParam can leave a pending value jump scheduled                                                                       | packages/tone/src/held.ts:27 (hold)                                  |     7 |     1 | medium   |
| D34 | Dropping a sound after it was detached leaves targets attached afterward still running                                                       | packages/tone/src/sound.ts:99 (wire, Sound.drop)                     |     8 |     1 | medium   |
| D35 | A rate ramp ending in a pause can trigger nearly a million projections in one audio write                                                    | packages/tone/src/clock-window.ts:33 (mixGrid)                       |     9 |     5 | high     |
| D36 | Audio automation smears the steps of a gridded mix                                                                                           | packages/tone/src/drive.ts:267 (write)                               |     9 |     5 | medium   |
| D37 | A replayed sound drop leaves the restored voices playing                                                                                     | packages/tone/src/sound.ts:120 (drop)                                |     9 |     5 | medium   |
| D38 | Wiring reserves parameters for vector channels that can never drive them                                                                     | packages/tone/src/sound.ts:87 (wire)                                 |     9 |     3 | medium   |
| D39 | A refused sound drop still unwires the node                                                                                                  | packages/tone/src/sound.ts:119 (Sound.drop)                          |    10 |     3 | medium   |
| D40 | A delayed write while running backward uses the sync's old pose                                                                              | packages/tone/src/drive.ts:258 (write)                               |    10 |     2 | medium   |
| D41 | A refused cancellation leaves the driver done and the booker active                                                                          | packages/tone/src/drive.ts:325 (cancel)                              |    10 |     3 | medium   |
| D42 | Wiring silently skips non-enumerable kit channels                                                                                            | packages/tone/src/sound.ts:85 (wire)                                 |    10 |     2 | low      |
| D43 | Fast sine modulation exceeds the advertised line-fit tolerance                                                                               | packages/tone/src/lines.ts:35 (lines)                                |    10 |     1 | low      |
| D44 | A failed driver creation leaves a seek listener registered                                                                                   | packages/tone/src/drive.ts:145 (drive)                               |    12 |     1 | low      |
| D45 | An overlapping write ramps into a newly cued jump instead of stepping                                                                        | packages/tone/src/drive.ts:294 (Driver.write)                        |    12 |     1 | medium   |
| D46 | A known easing can lose its entire local bend between line probes                                                                            | packages/tone/src/lines.ts:38 (lines)                                |    12 |     1 | low      |
| D47 | Copying a Player that is still loading loses the sample being loaded                                                                         | packages/tone/src/sound.ts:169 (remake)                              |    12 |     1 | low      |
| D48 | A write that starts at a loop boundary can rewrite the already scheduled ramp leading into the jump                                          | packages/tone/src/drive.ts:291 (write)                               |    13 |     1 | medium   |
