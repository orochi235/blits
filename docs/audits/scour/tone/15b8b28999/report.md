# tone: saturation

Repeated blind reviews of the area `tone` (6 files, 453 lines) at the frozen commit
`15b8b28999`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (14.4%). The next defect should cost about $0.10. `skulkr scour report tone` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        9 |   9 |        9 |   9 |   0 |          – |      – |        – | $0.16 |    $0.02 |     1.2 |
|   2 | codex  |       13 |   5 |       14 |   6 |   8 |       15.1 |    1.1 |     7.4% | $0.20 |    $0.03 |     1.9 |
|   3 | codex  |       12 |   3 |       17 |   7 |   3 |       22.4 |    5.4 |    14.4% | $0.16 |    $0.03 |     1.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       17 |       22.4 |    5.4 |    14.4% |       – |
| all sources | Chao2     |         3 |       17 |        3.0 |    5.4 |    14.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                             | where                                                                | first | codex | severity |
|-----|------------------------------------------------------------------------------------|----------------------------------------------------------------------|------:|------:|----------|
| D1  | A driver created after the first sync cancels automation at NaN                    | packages/tone/src/drive.ts:174 (write)                               |     1 |     3 | medium   |
| D2  | An explicitly undefined optional target throws on write                            | packages/tone/src/drive.ts:156 (attach)                              |     1 |     3 | medium   |
| D3  | A throwing cancellation callback leaves the driver and booker partly attached      | packages/tone/src/drive.ts:239 (cancel)                              |     1 |     3 | medium   |
| D4  | A hold can skip an exact automation point                                          | packages/tone/src/held.ts:20 (hold)                                  |     1 |     3 | low      |
| D5  | A rate ramp makes the audio sampling grid much coarser than requested              | packages/tone/src/drive.ts:188 (write)                               |     1 |     3 | medium   |
| D6  | A numeric channel ramps across a stretch where it has no value                     | packages/tone/src/drive.ts:202 (write)                               |     1 |     1 | medium   |
| D7  | Tag and score filters leave unselected voices audible through parameter automation | packages/tone/src/drive.ts:187 (write)                               |     1 |     2 | medium   |
| D8  | Sound factories allocate nodes before rejecting a missing kit or cancelled driver  | packages/tone/src/drive.ts:147 (synth, polySynth, oscillator, noise) |     1 |     3 | medium   |
| D9  | Copying a PolySynth subclass returns a base PolySynth                              | packages/tone/src/sound.ts:96 (remake)                               |     1 |     3 | medium   |
| D10 | Dropping an old sound can restore its stale base over a newer sound's base         | packages/tone/src/sound.ts:72 (wire, sound.drop)                     |     2 |     1 | low      |
| D11 | A failed parameter reset leaves a dropped sound's voices alive                     | packages/tone/src/sound.ts:74 (wire, sound.drop)                     |     2 |     2 | medium   |
| D12 | A linear volume cue produces a nonlinear ramp in decibels                          | packages/tone/src/drive.ts:232 (drive, write)                        |     2 |     1 | medium   |
| D13 | A throwing target can strand a detached node                                       | packages/tone/src/drive.ts:164 (drive, detach)                       |     2 |     2 | medium   |
| D14 | Short eased curves exceed the stated ramp error bound                              | packages/tone/src/lines.ts:28 (lines, split)                         |     2 |     1 | low      |
| D15 | A rate reversal inside the lookahead can erase the forward part of the curve.      | packages/tone/src/drive.ts:185 (write)                               |     3 |     1 | medium   |
| D16 | Copying after driver cancellation constructs an unreachable Tone node.             | packages/tone/src/sound.ts:60 (copy)                                 |     3 |     1 | low      |
| D17 | A delayed write uses the audio time captured during sync.                          | packages/tone/src/drive.ts:171 (write)                               |     3 |     1 | medium   |
