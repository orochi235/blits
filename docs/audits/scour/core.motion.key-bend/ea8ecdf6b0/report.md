# core.motion.key-bend: saturation

Repeated blind reviews of the area `core.motion.key-bend` (4 files, 976 lines) at the frozen commit
`ea8ecdf6b0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D5 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.13. `skulkr ledger report core.motion.key-bend` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        6 |   6 |        6 |   6 |   0 |          – |      – |        – | $0.27 |    $0.04 |     1.8 |
|   2 | codex  |        8 |   5 |       11 |   8 |   3 |       16.3 |    5.3 |    32.7% | $0.32 |    $0.05 |     2.1 |
|   3 | codex  |        6 |   3 |       14 |  11 |   0 |       50.7 |   36.7 |    50.0% | $0.35 |    $0.07 |     2.8 |
|   4 | codex  |        8 |   2 |       16 |  10 |   3 |       28.5 |   12.5 |    29.8% | $0.27 |    $0.08 |     1.6 |
|   5 | codex  |        9 |   3 |       19 |  11 |   4 |       31.1 |   12.1 |    25.2% | $0.32 |    $0.08 |     2.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       19 |       31.1 |   12.1 |    25.2% |       – |
| all sources | Chao2     |         5 |       19 |        5.0 |   12.1 |    25.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                | where                                              | first | codex | severity |
|-----|---------------------------------------------------------------------------------------|----------------------------------------------------|------:|------:|----------|
| D1  | Path pacing moves a track before its first stop is reached                            | src/values/motion/key-path.ts:194 (alongPath)      |     – |     0 | medium   |
| D2  | Pacing drops easing overshoot on curved segments but keeps it on others               | src/values/motion/key-path.ts:171 (alongSpan)      |     – |     0 | medium   |
| D3  | Facing turns early at the stationary point of a reversing Bézier span                 | src/values/motion/key-path.ts:220 (tangentAt)      |     – |     0 | low      |
| D4  | Path pacing shows the last value before coincident stops are reached                  | src/values/motion/key-path.ts:194 (alongPath)      |     – |     0 | low      |
| D5  | Whole-path pacing clips easing overshoot when the path's endpoint has a repeated stop | src/values/motion/key-path.ts:405 (spotAt)         |     1 |     5 | medium   |
| D6  | Facing skips movement elsewhere in the current lerp segment during a hold             | src/values/motion/key-face.ts:200 (directionAt)    |     1 |     5 | medium   |
| D7  | Facing samples overwrite the position already read from a borrowed lerp result        | src/values/motion/key-face.ts:282 (lerpWay)        |     1 |     1 | medium   |
| D8  | Facing throws when a nullable position lerp returns null between vector stops         | src/values/motion/key-face.ts:283 (lerpWay)        |     1 |     2 | medium   |
| D9  | Retargeting can mistake a continuous lerp with a delayed start for a step             | src/values/motion/key-bend.ts:69 (startDerivative) |     1 |     5 | medium   |
| D10 | Path-paced facing ignores a retarget bend after the first stop                        | src/values/motion/key-face.ts:253 (heading)        |     1 |     1 | medium   |
| D11 | Facing uses degrees when the playing mix supplies a radian angle                      | src/values/motion/key-face.ts:143 (faceTrack)      |     2 |     3 | medium   |
| D12 | A diving easing bends a clamped lerp using the wrong side of its starting derivative  | src/values/motion/key-bend.ts:44 (startDerivative) |     2 |     1 | medium   |
| D13 | An unpaced cubic can face backward during an easing overshoot                         | src/values/motion/key-path.ts:360 (tangentAt)      |     2 |     1 | medium   |
| D14 | Retargeting a long sampled path can throw while copying its spans                     | src/values/motion/key-path.ts:111 (pathFrom)       |     2 |     1 | low      |
| D15 | A path-paced face defaults east when its easing starts at the final stop              | src/values/motion/key-face.ts:213 (firstWay)       |     2 |     2 | low      |
| D16 | A path-paced face can turn to a segment the retarget never reached                    | src/values/motion/key-face.ts:177 (directionAt)    |     3 |     2 | medium   |
| D17 | A face points backward at a stationary point on a monotone custom curve               | src/values/motion/key-face.ts:268 (lerpWay)        |     3 |     1 | low      |
| D18 | A face treats a stock replacement-axis jump as diagonal motion                        | src/values/motion/key-face.ts:268 (lerpWay)        |     3 |     2 | low      |
| D19 | Facing samples a custom interpolator outside its stated sampling domain               | src/values/motion/key-face.ts:276 (lerpWay)        |     4 |     1 | medium   |
| D20 | A path-paced instantaneous jump supplies a heading despite traveling no segment       | src/values/motion/key-face.ts:237 (travels)        |     4 |     1 | low      |
| D21 | An antipodal quaternion key drops the incoming angular velocity on a retarget         | src/values/motion/key-bend.ts:182 (turnBy)         |     5 |     1 | medium   |
| D22 | A paced track with an incompatible base forgets its arrival heading at a hold         | src/values/motion/key-face.ts:122 (faceTrack)      |     5 |     1 | low      |
| D23 | Facing picks the outgoing direction at an early reversal in a custom lerp             | src/values/motion/key-face.ts:276 (lerpWay)        |     5 |     1 | low      |
