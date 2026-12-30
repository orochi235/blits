# core.mix.signals.reading: saturation

Repeated blind reviews of the area `core.mix.signals.reading` (4 files, 853 lines) at the frozen commit
`26a5da3a20`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D49 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.48. `skulkr ledger report core.mix.signals.reading` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        4 |   4 |   0 |          – |      – |        – | $0.58 |    $0.14 |     3.2 |
|   2 | codex  |        3 |   3 |        7 |   7 |   0 |       17.5 |   10.5 |    75.0% | $0.59 |    $0.17 |     4.5 |
|   3 | codex  |        4 |   3 |       10 |   9 |   1 |       22.0 |   12.0 |    73.6% | $0.64 |    $0.18 |     4.3 |
|   4 | codex  |        3 |   0 |       10 |   8 |   1 |       20.5 |   10.5 |    56.8% | $0.47 |    $0.23 |     3.2 |
|   5 | codex  |        3 |   0 |       11 |   8 |   2 |       23.8 |   12.8 |    44.4% | $0.53 |    $0.26 |     3.6 |
|   6 | codex  |        3 |   3 |       14 |  11 |   2 |       39.2 |   25.2 |    54.0% | $0.42 |    $0.23 |     2.4 |
|   7 | codex  |        4 |   2 |       16 |  12 |   3 |       36.6 |   20.6 |    50.3% | $0.55 |    $0.24 |     3.3 |
|   8 | codex  |        3 |   1 |       17 |  12 |   3 |       38.0 |   21.0 |    44.8% | $0.43 |    $0.25 |     2.6 |
|   9 | codex  |        3 |   0 |       17 |  10 |   5 |       25.9 |    8.9 |    31.7% | $0.54 |    $0.28 |     3.8 |
|  10 | codex  |        3 |   1 |       18 |  10 |   6 |       25.5 |    7.5 |    28.5% | $0.37 |    $0.28 |     2.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        7 |        7.4 |    0.4 |     6.7% |       – |
| all sources | Chao2     |        25 |       27 |       10.0 |   13.4 |    26.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                         | where                                                                                   | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A lane blend reads the same signal again when its value is NaN                                 | src/engine/mix/signals/blend.ts:99 (laneRead)                                           |     – |     0 | medium   |
| D2  | A blend shares patch-private kept state between its members                                    | src/engine/mix/signals/blend.ts:119 (shareKept)                                         |     – |     0 | medium   |
| D3  | A blend keeps its last general-path subject alive after drop                                   | src/engine/mix/signals/blend.ts:84 (blended)                                            |     – |     0 | low      |
| D4  | Blend state can restart when the first reader already keeps patch state                        | src/engine/mix/signals/blend.ts:117 (shareKept)                                         |     – |     0 | medium   |
| D5  | An input-triggered lane refill reuses an old blend reading                                     | src/engine/mix/signals/blend.ts:101 (laneRead)                                          |     – |     0 | medium   |
| D6  | A live blend retains retired alternatives and their subject records.                           | src/engine/mix/signals/blend.ts:16 (Blend.members)                                      |     – |     0 | medium   |
| D7  | An unrelated input change advances a blend's stateful selector a second time in the same frame | src/engine/mix/signals/blend.ts:149 (blended)                                           |     – |     0 | medium   |
| D8  | A blend member that takes over after a seek resumes an obsolete selector state                 | src/engine/mix/signals/blend.ts:231 (shareKept)                                         |     – |     0 | medium   |
| D9  | Watching balls can take exponential time for shared signal dependencies                        | src/engine/mix/signals/around.ts:16 (eachBall)                                          |     – |     0 | low      |
| D10 | An overshooting around easing returns weights outside the signal range                         | src/engine/mix/signals/around.ts:87 (around)                                            |     – |     0 | low      |
| D11 | A projected drop can leave a subject visible to an around signal                               | src/engine/mix/signals/around.ts:71 (around)                                            |     – |     0 | medium   |
| D12 | A NaN ball coordinate invalidates every lane probe                                             | src/engine/mix/signals/around.ts:48 (ballsStand)                                        |     – |     0 | low      |
| D13 | A laned around signal does not notice when positions change in its source mix                  | src/engine/mix/signals/around.ts:19 (eachBall)                                          |     – |     0 | medium   |
| D14 | A live probe nested inside a projection reads the projection's spatial indices                 | src/engine/mix/signals/around.ts:81 (around)                                            |     – |     0 | medium   |
| D15 | With jump-start easing, around does not return the zero its docs promise at the radius         | src/engine/mix/signals/around.ts:103 (around)                                           |     – |     0 | low      |
| D16 | An unrelated input change reruns a laned blend's selector                                      | src/engine/mix/signals/blend.ts:148 (revision)                                          |     – |     0 | medium   |
| D17 | Moving a ball along an unused axis invalidates a blend selector                                | src/engine/mix/signals/around.ts:66 (watchBalls)                                        |     – |     0 | low      |
| D18 | A nested general probe can use a different selector reading from the lane fill                 | src/engine/mix/signals/blend.ts:206 (blended)                                           |     – |     0 | medium   |
| D19 | Shrinking an around ball to a point removes its center weight                                  | src/engine/mix/signals/around.ts:143 (around)                                           |     – |     0 | low      |
| D20 | A current-time projection advances a blend selector that was already read                      | src/engine/mix/signals/blend.ts:98 (ownBlend)                                           |     – |     0 | medium   |
| D21 | Rebuilding a blend member can reset the selector when that member takes over                   | src/engine/mix/signals/blend.ts:230 (blended)                                           |     – |     0 | medium   |
| D22 | A read-ahead weight can reuse a selector value after its level changes                         | src/engine/mix/signals/blend.ts:272 (blendedAhead)                                      |     – |     0 | low      |
| D23 | Projecting past the first member's end loses the selector's progress at earlier events         | src/engine/mix/signals/blend.ts:230 (blended)                                           |     – |     0 | medium   |
| D24 | A retired blend keeps its selector cache alive through a retained handle                       | src/engine/mix/signals/blend.ts:106 (unjoin)                                            |     – |     0 | low      |
| D25 | A follower's wake time in one mix freezes the same follower in another                         | src/engine/mix/signals/follow.ts:38 (gapOf)                                             |     – |     0 | medium   |
| D26 | A late subject starting from an explicit value can leave its follower asleep                   | src/engine/mix/signals/follow.ts:92 (slew), src/engine/mix/signals/follow.ts:144 (lag)  |     – |     0 | medium   |
| D27 | A gate ignores new input on later frames of a paused clock                                     | src/engine/mix/signals/follow.ts:181 (gate)                                             |     – |     0 | medium   |
| D28 | Nested projections clear the outer projection's motion context                                 | src/engine/mix/signals/reading.ts:7 (reading)                                           |     – |     0 | medium   |
| D29 | A zero-time slew can ignore input changes and reduced motion while mix time is paused.         | src/engine/mix/signals/follow.ts:92 (slew)                                              |     – |     0 | medium   |
| D30 | A missing input can permanently poison a smoothed weight.                                      | src/engine/mix/signals/follow.ts:94 (slew)                                              |     – |     0 | medium   |
| D31 | Lag with a zero floor can reach zero while its exponential tail is still representable.        | src/engine/mix/signals/follow.ts:150 (lag)                                              |     – |     0 | low      |
| D32 | A follower moves off its explicit starting value on its first read when the direction snaps    | src/engine/mix/signals/follow.ts:105 (slew), src/engine/mix/signals/follow.ts:159 (lag) |     – |     0 | low      |
| D33 | Lag skips its landing floor when the input moves at a paused timestamp                         | src/engine/mix/signals/follow.ts:160 (lag)                                              |     – |     0 | low      |
| D34 | The public slew step disagrees with the follower under reduced motion                          | src/engine/mix/signals/follow.ts:94 (slewStep)                                          |     – |     0 | low      |
| D35 | A follower with a starting value can jump on its second read at the same timestamp             | src/engine/mix/signals/follow.ts:120 (slew), src/engine/mix/signals/follow.ts:183 (lag) |     5 |     1 | medium   |
| D36 | A current-time projection loses the selector sample if the live mix probes a later frame first | src/engine/mix/signals/blend.ts:119 (ownBlend)                                          |     1 |     3 | medium   |
| D37 | A dry blend read can restart the selector on a sibling that has yet to sample                  | src/engine/mix/signals/blend.ts:311 (blendedAhead)                                      |     1 |     1 | medium   |
| D38 | A follower can put the mix to sleep while another subject is still easing                      | src/engine/mix/signals/follow.ts:29 (note)                                              |     1 |     1 | medium   |
| D39 | Projecting the first frame after a follower wakes counts the sleep as movement                 | src/engine/mix/signals/follow.ts:34 (gapOf)                                             |     1 |     4 | medium   |
| D40 | A live handle read inside a historical projection uses historical spatial inputs               | src/engine/mix/signals/reading.ts:66 (readLive)                                         |     1 |     1 | medium   |
| D41 | A hard-edged around ball can drop a subject sitting at the supplied radius                     | src/engine/mix/signals/around.ts:163 (around)                                           |     2 |     1 | low      |
| D42 | A blend counts a lane fill that was never probed as a selector sample                          | src/engine/mix/signals/blend.ts:247 (blended)                                           |     2 |     2 | medium   |
| D43 | A follower can freeze when playback resumes forward at a time below an earlier wake            | src/engine/mix/signals/follow.ts:37 (gapOf)                                             |     2 |     1 | medium   |
| D44 | A bounded lane can make around read another subject's position for the undefined subject       | src/engine/mix/signals/around.ts:148 (around)                                           |     3 |     1 | low      |
| D45 | A current-time projection can reset the selector after a rebuilt blend member takes over       | src/engine/mix/signals/blend.ts:227 (blended)                                           |     3 |     2 | medium   |
| D46 | Signed zero can advance a spatial blend selector without any change in position                | src/engine/mix/signals/around.ts:73 (watchBalls)                                        |     3 |     1 | low      |
| D47 | Blend projections lose the prototype of a selector's kept class instance                       | src/engine/mix/signals/blend.ts:391 (copySelectorKeeps)                                 |     6 |     2 | medium   |
| D48 | A callback crossing out of a role probe can still route back into the role copy                | src/engine/mix/signals/reading.ts:70 (readLive)                                         |     6 |     2 | medium   |
| D49 | A throwing blend selector can leave its follower count permanently negative                    | src/engine/mix/signals/blend.ts:297 (blended)                                           |     6 |     5 | medium   |
| D50 | A blend selector can take over state that a member patch keeps under the same owner            | src/engine/mix/signals/blend.ts:400 (putKeeps)                                          |     7 |     2 | medium   |
| D51 | A follower spends time from before a seek on the first new input after it                      | src/engine/mix/signals/follow.ts:70 (gapOf)                                             |     7 |     1 | medium   |
| D52 | An isolated blend weight read gives the patch a second copy of the same kept entry             | src/engine/mix/signals/blend.ts:368 (blendedAhead)                                      |     8 |     2 | medium   |
| D53 | An isolated follower sample can mark the live mix as moving                                    | src/engine/mix/signals/follow.ts:34 (note)                                              |    10 |     1 | low      |
