# core.time.map: saturation

Repeated blind reviews of the area `core.time.map` (1 file, 808 lines) at the frozen commit
`8b5163cca3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.28. `skulkr ledger report core.time.map` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.24 |    $0.05 |     1.6 |
|   2 | codex  |        2 |   2 |        7 |   7 |   0 |       17.5 |   10.5 |    75.0% | $0.21 |    $0.06 |     1.6 |
|   3 | codex  |        3 |   2 |        9 |   8 |   1 |       18.3 |    9.3 |    71.1% | $0.21 |    $0.07 |     1.5 |
|   4 | codex  |        4 |   4 |       13 |  12 |   1 |       37.8 |   24.8 |    81.2% | $0.38 |    $0.08 |     2.3 |
|   5 | codex  |        6 |   2 |       15 |  10 |   5 |       23.0 |    8.0 |    40.0% | $0.49 |    $0.10 |     3.2 |
|   6 | codex  |        6 |   3 |       17 |  12 |   2 |       47.0 |   30.0 |    45.0% | $0.40 |    $0.11 |     2.6 |
|   7 | codex  |        5 |   0 |       17 |  10 |   4 |       27.7 |   10.7 |    29.4% | $0.36 |    $0.13 |     2.3 |
|   8 | codex  |        4 |   2 |       19 |  12 |   4 |       34.8 |   15.8 |    32.2% | $0.42 |    $0.14 |     3.3 |
|   9 | codex  |        4 |   2 |       22 |  15 |   3 |       55.3 |   33.3 |    37.6% | $0.44 |    $0.14 |     3.0 |
|  10 | codex  |        5 |   1 |       23 |  15 |   4 |       48.3 |   25.3 |    33.7% | $0.59 |    $0.16 |     4.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         2 |        6 |        8.0 |    2.0 |    25.0% |       – |
| all sources | Chao2     |        23 |       42 |       10.0 |   25.3 |    27.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                             | where                                                                   | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------|------:|------:|----------|
| D1  | Frozen state can step past a voice's end after a pause and keep-state seek                                         | src/engine/time/origin.ts:78 (keptEnd)                                  |     – |     0 | medium   |
| D2  | An owner cued backward dates later child origins to its own start                                                  | src/engine/time/origin.ts:139 (originOf)                                |     – |     0 | medium   |
| D3  | Reverse crossing history drops the backward leg of a ramp that turns forward                                       | src/engine/time/origin.ts:55 (pastRunBack)                              |     – |     0 | medium   |
| D4  | Dropping an intermediate clock loses the freeze cutoff after a keep-state seek                                     | src/engine/time/origin.ts:30 (leave)                                    |     – |     0 | medium   |
| D5  | Resuming an owner can advance the fade of a child cued while the owner was paused.                                 | src/engine/time/origin.ts:172 (startedAt)                               |     – |     0 | medium   |
| D6  | A seek can leave a stale backward crossing visible to a frozen subject.                                            | src/engine/time/origin.ts:31 (leave)                                    |     – |     0 | low      |
| D7  | An owned subject freezes at the wrong time after its owner's reverse speed changes                                 | src/engine/time/origin.ts:208 (ownedRunBack)                            |     – |     0 | medium   |
| D8  | A child freezing after its second pass through the end misses its final state step.                                | src/engine/time/origin.ts:156 (origin)                                  |     – |     0 | medium   |
| D9  | A keep-state owner seek past a child's end drops the unprobed time before the seek.                                | src/engine/time/origin.ts:85 (keptEnd)                                  |     – |     0 | medium   |
| D10 | Pausing an owner after a backward crossing hides the crossing from its frozen child.                               | src/engine/time/origin.ts:214 (ownedRunBack)                            |     – |     0 | medium   |
| D11 | Frequent owner rate writes can move an already established fade origin.                                            | src/engine/time/origin.ts:47 (leave)                                    |     – |     0 | medium   |
| D12 | A keep-state seek that lands exactly on the frozen end makes the patch step again                                  | src/engine/time/origin.ts:96 (keptLocalEnd)                             |     – |     0 | medium   |
| D13 | A frozen child can step to the first reverse crossing instead of the last                                          | src/engine/time/origin.ts:271 (ownedRunBack)                            |     – |     0 | medium   |
| D14 | Rewinding an owned rate write hides the clock that crossed a child's stagger                                       | src/engine/time/origin.ts:247 (clockAt)                                 |     – |     0 | medium   |
| D15 | A voice misses the backward crossing when a ramp turns from forward to reverse                                     | src/engine/time/origin.ts:74 (ranBackOn)                                |     – |     0 | medium   |
| D16 | Owned end detection misses the forward recrossing of the end during a reversing ramp                               | src/engine/time/origin.ts:218 (crossing)                                |     – |     0 | medium   |
| D17 | Freezing a child at its end ignores the backward edge of the owner's remap plateau                                 | src/engine/time/origin.ts:228 (crossing)                                |     – |     0 | medium   |
| D18 | An anchor to a past mix mark shifts when its owner changes rate                                                    | src/engine/time/origin.ts:237 (ownerReading)                            |     – |     0 | medium   |
| D19 | A nested owner's fade origin changes depending on whether it was probed before clock compaction                    | src/engine/time/origin.ts:314 (startedAt)                               |     – |     0 | medium   |
| D20 | A kept child seek can freeze state at an earlier visit to the same owner time instead of the current one           | src/engine/time/origin.ts:91 (keptEnd)                                  |     – |     0 | medium   |
| D21 | An owned subject whose owner pauses at its start edge freezes at the start of that pause instead of its end        | src/engine/time/origin.ts:284 (ownedRunBack)                            |     – |     0 | medium   |
| D22 | Pausing an owner can erase its child's last backward crossing                                                      | src/engine/time/origin.ts:214 (ownedRunBack)                            |     – |     0 | medium   |
| D23 | A child running forward through two negative rates loses its freeze cutoff                                         | src/engine/time/origin.ts:176 (origin)                                  |     – |     0 | medium   |
| D24 | An owner's keep-state seek across a child's end invents an earlier freeze cutoff                                   | src/engine/time/origin.ts:176 (origin)                                  |     – |     0 | medium   |
| D25 | A same-frame owner seek can make a newly cued child's fade start too early                                         | src/engine/time/origin.ts:195 (ownerReadingAt)                          |     – |     0 | medium   |
| D26 | A keep-state seek exactly to the freeze edge loses the earlier crossing                                            | src/engine/time/origin.ts:87 (keptEnd)                                  |     – |     0 | medium   |
| D27 | An owned, frozen, stateful voice loses the crossing time recorded by a keep-state seek                             | src/engine/time/origin.ts:156 (origin)                                  |     – |     0 | medium   |
| D28 | Trimming clock history changes the stagger origin of a subject that is first probed late                           | src/engine/time/origin.ts:47 (leave)                                    |     – |     0 | medium   |
| D29 | A keep-state seek steps a voice that was already frozen at its cue                                                 | src/engine/time/origin.ts:95 (keptEnd)                                  |     – |     0 | medium   |
| D30 | A projection ignores the cached start of a nested owner's fade, so it dates the fade differently from a live probe | src/engine/time/origin.ts:367 (startedAt)                               |     – |     0 | medium   |
| D31 | Frozen state steps past its end after a child clock change on a rewound branch                                     | src/engine/time/origin.ts:220 (endOrigin)                               |     – |     0 | medium   |
| D32 | A child cued while its owner is paused counts stateful time from before its cue                                    | src/engine/time/origin.ts:208 (origin)                                  |     – |     0 | medium   |
| D33 | A read of a past time older than the oldest kept clock extends the newest owned clock back to that time            | src/engine/time/origin.ts:303 (clockAt)                                 |     – |     0 | medium   |
| D34 | A frozen stateful patch loses the time its clock paused at the end                                                 | src/engine/time/origin.ts:113 (keptLocalEnd)                            |     9 |     1 | medium   |
| D35 | A keep-state owner seek skips the final state step of a child running backward                                     | src/engine/time/origin.ts:98 (keptEnd)                                  |     – |     0 | medium   |
| D36 | Under two reversed clocks, a stateful stagger's catch-up starts too early                                          | src/engine/time/origin.ts:208 (origin)                                  |     – |     0 | medium   |
| D37 | Owned reach predicts a crossing below the starting value of a ramp from rest.                                      | src/engine/time/map.ts:41 (nextReach)                                   |     1 |     1 | medium   |
| D38 | A seek back can leave a child reporting its old coast.                                                             | src/engine/time/map.ts:295 (crossing)                                   |     1 |     1 | medium   |
| D39 | A replaced waiting clock can date a child from before it was able to read.                                         | src/engine/time/map.ts:481 (datedOn)                                    |     1 |     1 | medium   |
| D40 | A seek under an accelerating backward owner misdates the child's rebuilt state.                                    | src/engine/time/map.ts:486 (datedOn)                                    |     1 |     1 | medium   |
| D41 | A seek at a remap plateau boundary can erase a run-back crossing.                                                  | src/engine/time/map.ts:379 (lastRunBack)                                |     1 |     1 | low      |
| D42 | History compaction misses an owner’s ramp turn when its parent runs backward.                                      | src/engine/time/map.ts:692 (turnsOf)                                    |     2 |     2 | medium   |
| D43 | Reverse crossing queries can date a child after its owner has closed.                                              | src/engine/time/map.ts:135 (search)                                     |     2 |     1 | medium   |
| D44 | An unremapped owner can date a future crossing before its reversing ramp.                                          | src/engine/time/map.ts:23 (mixTime)                                     |     3 |     1 | medium   |
| D45 | The owner clock's retained zone omits the lower end of a backward traversal.                                       | src/engine/time/map.ts:664 (ownerZone)                                  |     3 |     1 | medium   |
| D46 | Two reversing owners date a child's reach at the far edge of a forward plateau                                     | src/engine/time/map.ts:43 (through)                                     |     4 |     5 | medium   |
| D47 | A canceled top-level ramp leaves a phantom turn in the clock change list                                           | src/engine/time/map.ts:782 (turnsOf)                                    |     4 |     5 | low      |
| D48 | A child's past start mark moves when its owner changes rate                                                        | src/engine/time/map.ts:53 (through)                                     |     4 |     5 | medium   |
| D49 | Crossing counts an elapsed time skipped by a remap step and a seek at its landing                                  | src/engine/time/map.ts:335 (met)                                        |     4 |     4 | medium   |
| D50 | A clock origin can fall before the absolute start of a child anchored under a stopped owner                        | src/engine/time/map.ts:596 (openedAt)                                   |     5 |     1 | medium   |
| D51 | A pair of owner seeks at the same mix time can restore an origin its first seek invalidated                        | src/engine/time/map.ts:678 (lastShort)                                  |     5 |     1 | medium   |
| D52 | A child's fade-in can start before its owner exposes any children                                                  | src/engine/time/started.ts:37 (startedAt)                               |     6 |     2 | medium   |
| D53 | A rebuild seek on a waiting group can overflow the stack when its child opens                                      | src/engine/time/map.ts:590 (datedOn)                                    |     6 |     2 | high     |
| D54 | Historical owner readings bypass a mix-time start floor                                                            | src/engine/time/origin.ts:39 (ownerReadingAt)                           |     6 |     2 | medium   |
| D55 | A stepped child freezes at the entrance to an end plateau instead of stepping through its exit                     | src/engine/time/map.ts:887 (endReached)                                 |     8 |     1 | medium   |
| D56 | A stepped child loses the tail of a reverse plateau at its start                                                   | src/engine/time/map.ts:447 (lastRunBack)                                |     8 |     1 | medium   |
| D57 | A nested ramp projects the later of two crossings when its parent runs backward                                    | src/engine/time/map.ts:56 (through), src/engine/time/map.ts:90 (turnAt) |     9 |     2 | medium   |
| D58 | A nested fade can subtract the same anchored start delay twice                                                     | src/engine/time/map.ts:752 (ownerRead)                                  |     9 |     1 | medium   |
| D59 | A standalone transport stopped after reversing returns the wrong host time for its past                            | src/engine/time/map.ts:122 (firstReadOn)                                |    10 |     1 | medium   |
