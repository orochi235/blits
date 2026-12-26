# core.time.origin: saturation

Repeated blind reviews of the area `core.time.origin` (3 files, 988 lines) at the frozen commit
`f19819e02a`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Stopped: D55 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.35. `skulkr scour report core.time.origin` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.40 |    $0.20 |     2.4 |
|   2 | codex  |        2 |   1 |        3 |   2 |   1 |        3.3 |    0.3 |    25.0% | $0.34 |    $0.25 |     2.3 |
|   3 | codex  |        3 |   2 |        5 |   4 |   0 |        9.0 |    4.0 |    42.9% | $0.42 |    $0.23 |     2.9 |
|   4 | codex  |        2 |   0 |        5 |   3 |   1 |        6.1 |    1.1 |    27.3% | $0.38 |    $0.31 |     2.2 |
|   5 | codex  |        3 |   1 |        6 |   3 |   2 |        7.8 |    1.8 |    18.8% | $0.46 |    $0.33 |     3.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        18 |       18 |       33.7 |   15.7 |    27.6% |       – |
| all sources | Chao2     |        18 |       18 |        5.0 |   15.7 |    27.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                             | where                                                                       | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------|------:|------:|----------|
| D1  | A coincident child clock write hides an owner's backward seek from trim                                            | src/engine/time/trim.ts:112 (legsOf)                                        |     – |     0 | medium   |
| D2  | Joining across an omitted flat stretch can move an exact origin                                                    | src/engine/time/trim.ts:403 (joined)                                        |     – |     0 | medium   |
| D3  | Trimming protects the wrong pass of marks for a voice that starts backward                                         | src/engine/time/trim.ts:485 (zonesIn)                                       |     – |     0 | medium   |
| D4  | Trimming misses an owner's turn when an ancestor runs back over a saved rate change                                | src/engine/time/trim.ts:205 (breaksOf)                                      |     – |     0 | medium   |
| D5  | Trimming can lose the last arrival at an end when the clock later rests exactly there                              | src/engine/time/trim.ts:281 (endings)                                       |     – |     0 | medium   |
| D6  | Trimming can erase a forward seek that reset a subject's origin                                                    | src/engine/time/trim.ts:414 (joined)                                        |     – |     0 | medium   |
| D7  | A long retained owner history can throw during a child clock write                                                 | src/engine/time/trim.ts:222 (breaksOf)                                      |     – |     0 | medium   |
| D8  | Trimming misses readings just before a nested owner runs back out of its start                                     | src/engine/time/trim.ts:89 (localAt)                                        |     – |     0 | medium   |
| D9  | Trimming shifts the backward crossing used by a record frozen before its start                                     | src/engine/time/trim.ts:270 (endsOf)                                        |     – |     0 | medium   |
| D10 | Trimming can erase a reverse-started voice's last forward mark crossing                                            | src/engine/time/trim.ts:67 (trimmed), src/engine/time/trim.ts:277 (endings) |     – |     0 | medium   |
| D11 | A clock write at an owner's automatic jump can date the child's old clock on the far side of the jump              | src/engine/time/trim.ts:123 (legsOf)                                        |     – |     0 | medium   |
| D12 | Trimming forgets the played portions of clocks restored from older owned-voice stores                              | src/engine/time/trim.ts:103 (legsOf)                                        |     – |     0 | medium   |
| D13 | Rewinding an owned child past a ramp's turn also undoes the earlier ramp command                                   | src/engine/time/span-clock.ts:19 (unfit)                                    |     – |     0 | medium   |
| D14 | A new rate written at a restored anchor leaves a superseded later rate queued                                      | src/engine/time/span-clock.ts:25 (unfit)                                    |     – |     0 | medium   |
| D15 | A backdated child fade refits its span against the wrong clock                                                     | src/engine/time/span-clock.ts:91 (readingAt)                                |     – |     0 | medium   |
| D16 | Restoring an owner's rate leaves descendant fades fitted to the displaced clock                                    | src/engine/time/span-clock.ts:16 (unfit)                                    |     – |     0 | medium   |
| D17 | A historical span refit can read a child clock written after the refit time.                                       | src/engine/time/span-clock.ts:59 (readingAt)                                |     – |     0 | medium   |
| D18 | Frozen state can step past a voice's end after a pause and keep-state seek                                         | src/engine/time/origin.ts:78 (keptEnd)                                      |     – |     0 | medium   |
| D19 | An owner cued backward dates later child origins to its own start                                                  | src/engine/time/origin.ts:139 (originOf)                                    |     – |     0 | medium   |
| D20 | Reverse crossing history drops the backward leg of a ramp that turns forward                                       | src/engine/time/origin.ts:55 (pastRunBack)                                  |     – |     0 | medium   |
| D21 | Dropping an intermediate clock loses the freeze cutoff after a keep-state seek                                     | src/engine/time/origin.ts:30 (leave)                                        |     – |     0 | medium   |
| D22 | Resuming an owner can advance the fade of a child cued while the owner was paused.                                 | src/engine/time/origin.ts:172 (startedAt)                                   |     – |     0 | medium   |
| D23 | A seek can leave a stale backward crossing visible to a frozen subject.                                            | src/engine/time/origin.ts:31 (leave)                                        |     – |     0 | low      |
| D24 | An owned subject freezes at the wrong time after its owner's reverse speed changes                                 | src/engine/time/origin.ts:208 (ownedRunBack)                                |     – |     0 | medium   |
| D25 | A child freezing after its second pass through the end misses its final state step.                                | src/engine/time/origin.ts:156 (origin)                                      |     – |     0 | medium   |
| D26 | A keep-state owner seek past a child's end drops the unprobed time before the seek.                                | src/engine/time/origin.ts:85 (keptEnd)                                      |     – |     0 | medium   |
| D27 | Pausing an owner after a backward crossing hides the crossing from its frozen child.                               | src/engine/time/origin.ts:214 (ownedRunBack)                                |     – |     0 | medium   |
| D28 | Frequent owner rate writes can move an already established fade origin.                                            | src/engine/time/origin.ts:47 (leave)                                        |     – |     0 | medium   |
| D29 | A keep-state seek that lands exactly on the frozen end makes the patch step again                                  | src/engine/time/origin.ts:96 (keptLocalEnd)                                 |     – |     0 | medium   |
| D30 | A frozen child can step to the first reverse crossing instead of the last                                          | src/engine/time/origin.ts:271 (ownedRunBack)                                |     – |     0 | medium   |
| D31 | Rewinding an owned rate write hides the clock that crossed a child's stagger                                       | src/engine/time/origin.ts:247 (clockAt)                                     |     – |     0 | medium   |
| D32 | A voice misses the backward crossing when a ramp turns from forward to reverse                                     | src/engine/time/origin.ts:74 (ranBackOn)                                    |     – |     0 | medium   |
| D33 | Owned end detection misses the forward recrossing of the end during a reversing ramp                               | src/engine/time/origin.ts:218 (crossing)                                    |     – |     0 | medium   |
| D34 | Freezing a child at its end ignores the backward edge of the owner's remap plateau                                 | src/engine/time/origin.ts:228 (crossing)                                    |     – |     0 | medium   |
| D35 | An anchor to a past mix mark shifts when its owner changes rate                                                    | src/engine/time/origin.ts:237 (ownerReading)                                |     – |     0 | medium   |
| D36 | A nested owner's fade origin changes depending on whether it was probed before clock compaction                    | src/engine/time/origin.ts:314 (startedAt)                                   |     – |     0 | medium   |
| D37 | A kept child seek can freeze state at an earlier visit to the same owner time instead of the current one           | src/engine/time/origin.ts:91 (keptEnd)                                      |     – |     0 | medium   |
| D38 | An owned subject whose owner pauses at its start edge freezes at the start of that pause instead of its end        | src/engine/time/origin.ts:284 (ownedRunBack)                                |     – |     0 | medium   |
| D39 | Pausing an owner can erase its child's last backward crossing                                                      | src/engine/time/origin.ts:214 (ownedRunBack)                                |     – |     0 | medium   |
| D40 | A child running forward through two negative rates loses its freeze cutoff                                         | src/engine/time/origin.ts:176 (origin)                                      |     – |     0 | medium   |
| D41 | An owner's keep-state seek across a child's end invents an earlier freeze cutoff                                   | src/engine/time/origin.ts:176 (origin)                                      |     – |     0 | medium   |
| D42 | A same-frame owner seek can make a newly cued child's fade start too early                                         | src/engine/time/origin.ts:195 (ownerReadingAt)                              |     – |     0 | medium   |
| D43 | A keep-state seek exactly to the freeze edge loses the earlier crossing                                            | src/engine/time/origin.ts:87 (keptEnd)                                      |     – |     0 | medium   |
| D44 | An owned, frozen, stateful voice loses the crossing time recorded by a keep-state seek                             | src/engine/time/origin.ts:156 (origin)                                      |     – |     0 | medium   |
| D45 | Trimming clock history changes the stagger origin of a subject that is first probed late                           | src/engine/time/origin.ts:47 (leave)                                        |     – |     0 | medium   |
| D46 | A keep-state seek steps a voice that was already frozen at its cue                                                 | src/engine/time/origin.ts:95 (keptEnd)                                      |     – |     0 | medium   |
| D47 | A projection ignores the cached start of a nested owner's fade, so it dates the fade differently from a live probe | src/engine/time/origin.ts:367 (startedAt)                                   |     – |     0 | medium   |
| D48 | Frozen state steps past its end after a child clock change on a rewound branch                                     | src/engine/time/origin.ts:220 (endOrigin)                                   |     – |     0 | medium   |
| D49 | A child cued while its owner is paused counts stateful time from before its cue                                    | src/engine/time/origin.ts:208 (origin)                                      |     – |     0 | medium   |
| D50 | A read of a past time older than the oldest kept clock extends the newest owned clock back to that time            | src/engine/time/origin.ts:303 (clockAt)                                     |     – |     0 | medium   |
| D51 | A frozen stateful patch loses the time its clock paused at the end                                                 | src/engine/time/origin.ts:113 (keptLocalEnd)                                |     – |     0 | medium   |
| D52 | A keep-state owner seek skips the final state step of a child running backward                                     | src/engine/time/origin.ts:98 (keptEnd)                                      |     – |     0 | medium   |
| D53 | Under two reversed clocks, a stateful stagger's catch-up starts too early                                          | src/engine/time/origin.ts:208 (origin)                                      |     – |     0 | medium   |
| D54 | Restoring an arc's pose hold leaves the enter voice on a clock written after the hold point                        | src/engine/time/span-clock.ts:20 (unfit)                                    |     1 |     1 | medium   |
| D55 | Clock trimming can erase a delay first reached between two owner seeks in one frame                                | src/engine/time/trim.ts:207 (legsOf)                                        |     1 |     5 | medium   |
| D56 | Compaction treats a child's extrapolated clock below its start as play                                             | src/engine/time/trim.ts:238 (across)                                        |     2 |     1 | medium   |
| D57 | A span fit advances a pending span before its anchored start                                                       | src/engine/time/span-clock.ts:54 (readingAt)                                |     3 |     2 | medium   |
| D58 | Trimming counts a seek away from an exact endpoint as a new arrival                                                | src/engine/time/trim.ts:484 (passes)                                        |     3 |     2 | medium   |
| D59 | An anchored fade can start too early across an owner rate change                                                   | src/engine/time/origin.ts:39 (ownerAnchor)                                  |     5 |     1 | medium   |
