# core.mix.signals.signals: saturation

Repeated blind reviews of the area `core.mix.signals.signals` (5 files, 774 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (12.6%). The next defect should cost about $0.14. `skulkr scour report core.mix.signals.signals` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       13 |  13 |       13 |  13 |   0 |          – |      – |        – | $0.27 |    $0.02 |     2.2 |
|   2 | codex  |       14 |   4 |       17 |   7 |  10 |       18.2 |    1.2 |     6.7% | $0.29 |    $0.03 |     2.4 |
|   3 | codex  |       20 |   6 |       23 |   9 |   5 |       28.4 |    5.4 |    12.6% | $0.36 |    $0.04 |     3.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       23 |       28.4 |    5.4 |    12.6% |       – |
| all sources | Chao2     |         3 |       23 |        3.0 |    5.4 |    12.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                  | where                                                                                  | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A follower's wake time in one mix freezes the same follower in another                  | src/engine/mix/signals/follow.ts:38 (gapOf)                                            |     1 |     3 | medium   |
| D2  | Another mix's reads can make a moving follower look steady                              | src/engine/mix/signals/signals.ts:45 (steadyAt)                                        |     1 |     3 | medium   |
| D3  | A late subject starting from an explicit value can leave its follower asleep            | src/engine/mix/signals/follow.ts:92 (slew), src/engine/mix/signals/follow.ts:144 (lag) |     1 |     1 | medium   |
| D4  | A lane blend reads the same signal again when its value is NaN                          | src/engine/mix/signals/blend.ts:99 (laneRead)                                          |     1 |     2 | medium   |
| D5  | A blend shares patch-private kept state between its members                             | src/engine/mix/signals/blend.ts:119 (shareKept)                                        |     1 |     3 | medium   |
| D6  | A blend keeps its last general-path subject alive after drop                            | src/engine/mix/signals/blend.ts:84 (blended)                                           |     1 |     3 | low      |
| D7  | The first atRest call can contradict the pose already given by probe                    | src/engine/mix/signals/rests.ts:13 (atRest)                                            |     1 |     3 | medium   |
| D8  | A gate ignores new input on later frames of a paused clock                              | src/engine/mix/signals/follow.ts:181 (gate)                                            |     1 |     3 | medium   |
| D9  | A scale easing can move a clamped endpoint or erase NaN                                 | src/engine/mix/signals/signals.ts:267 (scale)                                          |     1 |     3 | medium   |
| D10 | An accepted finite scale range can overflow and lose its upper half                     | src/engine/mix/signals/signals.ts:262 (scale)                                          |     1 |     3 | low      |
| D11 | Collected mixes leave entries in the global input sleeper set                           | src/engine/mix/signals/signals.ts:71 (sleepers)                                        |     1 |     3 | low      |
| D12 | A paused mix can stay non-inert after an input change has been sampled                  | src/engine/mix/signals/rests.ts:64 (steadyWeight)                                      |     1 |     1 | medium   |
| D13 | atRest can replace a probe's answer with a newer lane fill                              | src/engine/mix/signals/rests.ts:15 (atRest)                                            |     1 |     2 | medium   |
| D14 | Blend state can restart when the first reader already keeps patch state                 | src/engine/mix/signals/blend.ts:117 (shareKept)                                        |     2 |     2 | medium   |
| D15 | Nested projections clear the outer projection's motion context                          | src/engine/mix/signals/reading.ts:7 (reading)                                          |     2 |     2 | medium   |
| D16 | An input-triggered lane refill reuses an old blend reading                              | src/engine/mix/signals/blend.ts:101 (laneRead)                                         |     2 |     2 | medium   |
| D17 | A frozen voice lets the ticker sleep through a scheduled fade                           | src/engine/mix/signals/rests.ts:77 (still)                                             |     2 |     1 | medium   |
| D18 | A zero-time slew can ignore input changes and reduced motion while mix time is paused.  | src/engine/mix/signals/follow.ts:92 (slew)                                             |     3 |     1 | medium   |
| D19 | A missing input can permanently poison a smoothed weight.                               | src/engine/mix/signals/follow.ts:94 (slew)                                             |     3 |     1 | medium   |
| D20 | Lag with a zero floor can reach zero while its exponential tail is still representable. | src/engine/mix/signals/follow.ts:150 (lag)                                             |     3 |     1 | low      |
| D21 | A nested atRest call can overwrite an outer subject's partial pose.                     | src/engine/mix/signals/rests.ts:25 (atRest)                                            |     3 |     1 | medium   |
| D22 | An unrelated level change wakes every sleeping mix with a signal weight.                | src/engine/mix/signals/signals.ts:153 (touch)                                          |     3 |     1 | medium   |
| D23 | A live blend retains retired alternatives and their subject records.                    | src/engine/mix/signals/blend.ts:16 (Blend.members)                                     |     3 |     1 | medium   |
