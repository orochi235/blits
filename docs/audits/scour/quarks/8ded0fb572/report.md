# quarks: saturation

Repeated blind reviews of the area `quarks` (7 files, 585 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D26 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.15. `skulkr ledger report quarks` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       12 |  12 |       11 |  11 |   0 |          – |      – |        – | $0.27 |    $0.02 |     2.1 |
|   2 | codex  |        9 |   2 |       13 |   6 |   7 |       14.3 |    1.3 |     9.0% | $0.21 |    $0.04 |     1.8 |
|   3 | codex  |       10 |   3 |       16 |   6 |   6 |       18.0 |    2.0 |    10.0% | $0.14 |    $0.04 |     1.4 |
|   4 | codex  |        5 |   5 |       21 |  11 |   6 |       28.6 |    7.6 |    23.0% | $0.37 |    $0.05 |     2.1 |
|   5 | codex  |        3 |   1 |       22 |  10 |   8 |       27.0 |    5.0 |    18.8% | $0.32 |    $0.06 |     1.6 |
|   6 | codex  |        6 |   2 |       24 |  10 |   8 |       29.2 |    5.2 |    17.2% | $0.37 |    $0.07 |     1.8 |
|   7 | codex  |        4 |   4 |       28 |  14 |   8 |       38.5 |   10.5 |    24.5% | $0.20 |    $0.07 |     1.2 |
|   8 | codex  |        5 |   1 |       29 |  12 |  11 |       34.7 |    5.7 |    18.3% | $0.25 |    $0.07 |     1.9 |
|   9 | codex  |        5 |   1 |       30 |  12 |   9 |       37.1 |    7.1 |    17.7% | $0.23 |    $0.08 |     1.6 |
|  10 | codex  |        6 |   2 |       32 |  14 |   8 |       43.0 |   11.0 |    19.7% | $0.22 |    $0.08 |     1.6 |
|  11 | codex  |        4 |   1 |       33 |  15 |   8 |       45.8 |   12.8 |    20.2% | $0.19 |    $0.08 |     1.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        9 |       17.0 |    8.0 |    19.3% |       – |
| all sources | Chao2     |        11 |       33 |       11.0 |   12.8 |    20.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                      | where                                                                                  | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | One subject's speed multiplier can change another system's unchanneled size                                 | packages/quarks/src/drive.ts:167 (emit), packages/quarks/src/drive.ts:288 (write)      |     1 |     2 | medium   |
| D2  | A burst on a subject attached to two drivers goes to whichever writes first                                 | packages/quarks/src/drive.ts:262 (write)                                               |     1 |     2 | medium   |
| D3  | An empty driver leaves its burst tag registered for the lifetime of the mix                                 | packages/quarks/src/drive.ts:104 (drainers), packages/quarks/src/drive.ts:219 (detach) |     1 |     3 | low      |
| D4  | A null burst payload aborts the frame and discards valid bursts in the same drain                           | packages/quarks/src/drive.ts:258 (write)                                               |     1 |     2 | medium   |
| D5  | Dropping an emitter inside its position callback can still spawn particles and leave its generators scaled  | packages/quarks/src/drive.ts:143 (emit), packages/quarks/src/drive.ts:288 (write)      |     1 |     3 | medium   |
| D6  | A failed probe can emit a queued burst using an incomplete pose                                             | packages/quarks/src/drive.ts:247 (write), packages/quarks/src/drive.ts:274 (write)     |     1 |     1 | medium   |
| D7  | A behavior that throws after particles are born leaves the emitted map short                                | packages/quarks/src/drive.ts:279 (write)                                               |     1 |     2 | medium   |
| D8  | Exact carry receives already-rounded capped frame time                                                      | packages/quarks/src/drive.ts:237 (write)                                               |     1 |     2 | low      |
| D9  | A sufficiently large finite rate makes exact carry loop forever                                             | packages/quarks/src/carry.ts:46 (Carry.take)                                           |     1 |     3 | low      |
| D10 | A finite product can permanently poison exact carry                                                         | packages/quarks/src/carry.ts:13 (twoProduct)                                           |     1 |     3 | low      |
| D11 | Dropping a source after removing its mix from a transport leaves emitters attached                          | packages/quarks/src/source.ts:76 (drop)                                                |     1 |     2 | medium   |
| D12 | A burst queued during emission can run in the current write                                                 | packages/quarks/src/drive.ts:274 (write)                                               |     1 |     1 | medium   |
| D13 | The write API promises an empty first rate write even though elapsed time can already be owed.              | packages/quarks/src/drive.ts:66 (Driver.write)                                         |     2 |     1 | low      |
| D14 | Live capture stops checking the world-space prerequisite after attachment.                                  | packages/quarks/src/authored.ts:35 (capture)                                           |     2 |     2 | low      |
| D15 | A subject's position callback can observe a generator still scaled for the preceding subject.               | packages/quarks/src/drive.ts:142 (emit)                                                |     3 |     1 | medium   |
| D16 | Speed scaling can also change the particle's start rotation.                                                | packages/quarks/src/authored.ts:39 (Authored.capture)                                  |     3 |     1 | medium   |
| D17 | Drivers reject custom-only kits even when emission uses host rates or explicit bursts.                      | packages/quarks/src/drive.ts:112 (drive)                                               |     3 |     1 | medium   |
| D18 | An invalid live capture aborts the write and skips emission on every other system                           | packages/quarks/src/drive.ts:228 (write)                                               |     4 |     2 | medium   |
| D19 | Exact emission loses a whole particle when writes split an elapsed second                                   | packages/quarks/src/drive.ts:225 (write)                                               |     4 |     1 | medium   |
| D20 | Reattaching the last subject during a birth captures temporary (scaled) start values as authored            | packages/quarks/src/drive.ts:186 (attach)                                              |     4 |     3 | medium   |
| D21 | Source emitters can enter a mix whose subject type excludes them                                            | packages/quarks/src/source.ts:69 (wire)                                                |     4 |     3 | medium   |
| D22 | A nested write clears the outer write's emission counts                                                     | packages/quarks/src/drive.ts:223 (write)                                               |     4 |     1 | low      |
| D23 | A burst is lost when a rate callback adds its subject's attachment before the burst drain in the same write | packages/quarks/src/drive.ts:262 (write)                                               |     5 |     2 | low      |
| D24 | Scaling a shared trail generator for speed also scales the trail length                                     | packages/quarks/src/authored.ts:46 (Authored.capture)                                  |     6 |     1 | low      |
| D25 | A nested write during particle initialization changes the transform of the outer write's burst              | packages/quarks/src/drive.ts:162 (emit)                                                |     6 |     1 | low      |
| D26 | An emitter drop refused during a read still detaches the emitter                                            | packages/quarks/src/source.ts:64 (Emitter.drop)                                        |     7 |     5 | medium   |
| D27 | A revived emitter voice cannot be dropped again through its emitter                                         | packages/quarks/src/source.ts:65 (Emitter.drop)                                        |     7 |     4 | medium   |
| D28 | A tagged burst escapes a failed probe when its driver drains it                                             | packages/quarks/src/drive.ts:294 (Driver.write)                                        |     7 |     5 | medium   |
| D29 | A second driver can capture another driver's temporary start values as authored                             | packages/quarks/src/drive.ts:257 (Driver.write)                                        |     7 |     4 | low      |
| D30 | A nested write through another driver can change the outer system's birth values                            | packages/quarks/src/drive.ts:172 (emit)                                                |     8 |     1 | medium   |
| D31 | A queued patch burst on a second driver survives seeking back before its send                               | packages/quarks/src/drive.ts:299 (Driver.write)                                        |     9 |     1 | medium   |
| D32 | Float carry can miss the frame a capped host loop would emit on                                             | packages/quarks/src/drive.ts:278 (write)                                               |    10 |     1 | low      |
| D33 | The particles factory accepts an option that prevents every emitter from attaching                          | packages/quarks/src/drive.ts:66 (Driver.particles)                                     |    10 |     1 | low      |
| D34 | A second source drop misses voices revived by seeking                                                       | packages/quarks/src/source.ts:80 (Source.drop)                                         |    11 |     1 | medium   |
