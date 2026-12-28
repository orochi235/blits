# core.time.stints: saturation

Repeated blind reviews of the area `core.time.stints` (5 files, 988 lines) at the frozen commit
`8b206bb413`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D64 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.42. `skulkr ledger report core.time.stints` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.45 |    $0.23 |     3.9 |
|   2 | codex  |        3 |   2 |        4 |   3 |   1 |        4.8 |    0.8 |    36.0% | $0.40 |    $0.21 |     3.4 |
|   3 | codex  |        3 |   2 |        6 |   5 |   0 |       12.7 |    6.7 |    50.0% | $0.51 |    $0.23 |     4.0 |
|   4 | codex  |        3 |   2 |        8 |   6 |   1 |       13.6 |    5.6 |    49.1% | $0.35 |    $0.21 |     2.6 |
|   5 | codex  |        4 |   1 |        9 |   4 |   4 |       10.6 |    1.6 |    17.8% | $0.52 |    $0.25 |     4.0 |
|   6 | codex  |        4 |   2 |       11 |   6 |   3 |       16.0 |    5.0 |    26.3% | $0.50 |    $0.25 |     3.7 |
|   7 | codex  |        4 |   2 |       14 |   9 |   2 |       31.4 |   17.4 |    36.4% | $0.53 |    $0.23 |     4.7 |
|   8 | codex  |        4 |   2 |       16 |   9 |   4 |       24.9 |    8.9 |    29.6% | $0.45 |    $0.23 |     3.3 |
|   9 | codex  |        3 |   0 |       16 |   9 |   2 |       34.0 |   18.0 |    28.4% | $0.33 |    $0.25 |     2.1 |
|  10 | codex  |        3 |   0 |       16 |   9 |   2 |       34.2 |   18.2 |    26.0% | $0.42 |    $0.28 |     3.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        15 |       19 |       37.8 |   18.8 |    28.6% |       – |
| all sources | Chao2     |        15 |       19 |       10.0 |   18.8 |    28.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                             | where                                          | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------------|------------------------------------------------|------:|------:|----------|
| D1  | Rewinding an owned child past a ramp's turn also undoes the earlier ramp command                                   | src/engine/time/span-clock.ts:19 (unfit)       |     – |     0 | medium   |
| D2  | A new rate written at a restored anchor leaves a superseded later rate queued                                      | src/engine/time/span-clock.ts:25 (unfit)       |     – |     0 | medium   |
| D3  | A backdated child fade refits its span against the wrong clock                                                     | src/engine/time/span-clock.ts:91 (readingAt)   |     – |     0 | medium   |
| D4  | Restoring an owner's rate leaves descendant fades fitted to the displaced clock                                    | src/engine/time/span-clock.ts:16 (unfit)       |     – |     0 | medium   |
| D5  | A historical span refit can read a child clock written after the refit time.                                       | src/engine/time/span-clock.ts:59 (readingAt)   |     – |     0 | medium   |
| D6  | Frozen state can step past a voice's end after a pause and keep-state seek                                         | src/engine/time/origin.ts:78 (keptEnd)         |     – |     0 | medium   |
| D7  | An owner cued backward dates later child origins to its own start                                                  | src/engine/time/origin.ts:139 (originOf)       |     – |     0 | medium   |
| D8  | Reverse crossing history drops the backward leg of a ramp that turns forward                                       | src/engine/time/origin.ts:55 (pastRunBack)     |     – |     0 | medium   |
| D9  | Dropping an intermediate clock loses the freeze cutoff after a keep-state seek                                     | src/engine/time/origin.ts:30 (leave)           |     – |     0 | medium   |
| D10 | Resuming an owner can advance the fade of a child cued while the owner was paused.                                 | src/engine/time/origin.ts:172 (startedAt)      |     – |     0 | medium   |
| D11 | A seek can leave a stale backward crossing visible to a frozen subject.                                            | src/engine/time/origin.ts:31 (leave)           |     – |     0 | low      |
| D12 | An owned subject freezes at the wrong time after its owner's reverse speed changes                                 | src/engine/time/origin.ts:208 (ownedRunBack)   |     – |     0 | medium   |
| D13 | A child freezing after its second pass through the end misses its final state step.                                | src/engine/time/origin.ts:156 (origin)         |     – |     0 | medium   |
| D14 | A keep-state owner seek past a child's end drops the unprobed time before the seek.                                | src/engine/time/origin.ts:85 (keptEnd)         |     – |     0 | medium   |
| D15 | Pausing an owner after a backward crossing hides the crossing from its frozen child.                               | src/engine/time/origin.ts:214 (ownedRunBack)   |     – |     0 | medium   |
| D16 | Frequent owner rate writes can move an already established fade origin.                                            | src/engine/time/origin.ts:47 (leave)           |     – |     0 | medium   |
| D17 | A keep-state seek that lands exactly on the frozen end makes the patch step again                                  | src/engine/time/origin.ts:96 (keptLocalEnd)    |     – |     0 | medium   |
| D18 | A frozen child can step to the first reverse crossing instead of the last                                          | src/engine/time/origin.ts:271 (ownedRunBack)   |     – |     0 | medium   |
| D19 | Rewinding an owned rate write hides the clock that crossed a child's stagger                                       | src/engine/time/origin.ts:247 (clockAt)        |     – |     0 | medium   |
| D20 | A voice misses the backward crossing when a ramp turns from forward to reverse                                     | src/engine/time/origin.ts:74 (ranBackOn)       |     – |     0 | medium   |
| D21 | Owned end detection misses the forward recrossing of the end during a reversing ramp                               | src/engine/time/origin.ts:218 (crossing)       |     – |     0 | medium   |
| D22 | Freezing a child at its end ignores the backward edge of the owner's remap plateau                                 | src/engine/time/origin.ts:228 (crossing)       |     – |     0 | medium   |
| D23 | An anchor to a past mix mark shifts when its owner changes rate                                                    | src/engine/time/origin.ts:237 (ownerReading)   |     – |     0 | medium   |
| D24 | A nested owner's fade origin changes depending on whether it was probed before clock compaction                    | src/engine/time/origin.ts:314 (startedAt)      |     – |     0 | medium   |
| D25 | A kept child seek can freeze state at an earlier visit to the same owner time instead of the current one           | src/engine/time/origin.ts:91 (keptEnd)         |     – |     0 | medium   |
| D26 | An owned subject whose owner pauses at its start edge freezes at the start of that pause instead of its end        | src/engine/time/origin.ts:284 (ownedRunBack)   |     – |     0 | medium   |
| D27 | Pausing an owner can erase its child's last backward crossing                                                      | src/engine/time/origin.ts:214 (ownedRunBack)   |     – |     0 | medium   |
| D28 | A child running forward through two negative rates loses its freeze cutoff                                         | src/engine/time/origin.ts:176 (origin)         |     – |     0 | medium   |
| D29 | An owner's keep-state seek across a child's end invents an earlier freeze cutoff                                   | src/engine/time/origin.ts:176 (origin)         |     – |     0 | medium   |
| D30 | A same-frame owner seek can make a newly cued child's fade start too early                                         | src/engine/time/origin.ts:195 (ownerReadingAt) |     – |     0 | medium   |
| D31 | A keep-state seek exactly to the freeze edge loses the earlier crossing                                            | src/engine/time/origin.ts:87 (keptEnd)         |     – |     0 | medium   |
| D32 | An owned, frozen, stateful voice loses the crossing time recorded by a keep-state seek                             | src/engine/time/origin.ts:156 (origin)         |     – |     0 | medium   |
| D33 | Trimming clock history changes the stagger origin of a subject that is first probed late                           | src/engine/time/origin.ts:47 (leave)           |     – |     0 | medium   |
| D34 | A keep-state seek steps a voice that was already frozen at its cue                                                 | src/engine/time/origin.ts:95 (keptEnd)         |     – |     0 | medium   |
| D35 | A projection ignores the cached start of a nested owner's fade, so it dates the fade differently from a live probe | src/engine/time/origin.ts:367 (startedAt)      |     – |     0 | medium   |
| D36 | Frozen state steps past its end after a child clock change on a rewound branch                                     | src/engine/time/origin.ts:220 (endOrigin)      |     – |     0 | medium   |
| D37 | A child cued while its owner is paused counts stateful time from before its cue                                    | src/engine/time/origin.ts:208 (origin)         |     – |     0 | medium   |
| D38 | A read of a past time older than the oldest kept clock extends the newest owned clock back to that time            | src/engine/time/origin.ts:303 (clockAt)        |     – |     0 | medium   |
| D39 | A frozen stateful patch loses the time its clock paused at the end                                                 | src/engine/time/origin.ts:113 (keptLocalEnd)   |     – |     0 | medium   |
| D40 | A keep-state owner seek skips the final state step of a child running backward                                     | src/engine/time/origin.ts:98 (keptEnd)         |     – |     0 | medium   |
| D41 | Under two reversed clocks, a stateful stagger's catch-up starts too early                                          | src/engine/time/origin.ts:208 (origin)         |     – |     0 | medium   |
| D42 | Restoring an arc's pose hold leaves the enter voice on a clock written after the hold point                        | src/engine/time/span-clock.ts:20 (unfit)       |     – |     0 | medium   |
| D43 | A span fit advances a pending span before its anchored start                                                       | src/engine/time/span-clock.ts:54 (readingAt)   |     – |     0 | medium   |
| D44 | An anchored fade can start too early across an owner rate change                                                   | src/engine/time/origin.ts:39 (ownerAnchor)     |     – |     0 | medium   |
| D45 | An unbounded speed hint can still leave a feasible span over budget                                                | src/engine/time/fit.ts:185 (rescale)           |     – |     0 | medium   |
| D46 | A zero start share propagates NaN from a paused predecessor                                                        | src/engine/time/fit.ts:135 (layout)            |     – |     0 | medium   |
| D47 | An indeterminate overrun allowance makes otherwise valid fits fail                                                 | src/engine/time/fit.ts:267 (overrun)           |     – |     0 | low      |
| D48 | A skipped child can stay scheduled well beyond the span budget                                                     | src/engine/time/fit.ts:129 (layout)            |     – |     0 | medium   |
| D49 | Instant spill delays a skipped child's jump behind a queued sibling.                                               | src/engine/time/fit.ts:319 (settle)            |     – |     0 | medium   |
| D50 | Conclude can jump children at different times                                                                      | src/engine/time/fit.ts:251 (conclude)          |     – |     0 | medium   |
| D51 | Marking a child as ballast can stop an instant spill from jumping it                                               | src/engine/time/fit.ts:329 (settle)            |     – |     0 | medium   |
| D52 | A custom fit can pass its budget check by speeding up a pinned child                                               | src/engine/time/fit.ts:339 (settle)            |     – |     0 | medium   |
| D53 | Conclude can leave a skipped child waiting behind a nested span                                                    | src/engine/time/fit.ts:264 (conclude)          |     – |     0 | medium   |
| D54 | Unbounded speed can trigger a spill even when the children can fit                                                 | src/engine/time/fit.ts:205 (rescale)           |     – |     0 | medium   |
| D55 | Conclude can delay a jump past the child's own earliest time                                                       | src/engine/time/fit.ts:264 (conclude)          |     – |     0 | low      |
| D56 | Turning a ramp restamps an old seek that is still ahead of the voice                                               | src/engine/time/stints.ts:277 (turned)         |     – |     0 | medium   |
| D57 | Waking retimes clock writes from before the mix went to sleep                                                      | src/engine/time/stints.ts:331 (wokeStints)     |     – |     0 | medium   |
| D58 | Waking after a rate write moves an earlier seek's record rebuild                                                   | src/engine/time/stints.ts:333 (wokeStints)     |     – |     0 | medium   |
| D59 | The oldest history entry can leave a child clock used later in that same window unprotected from trimming          | src/engine/time/stints.ts:204 (trim)           |     – |     0 | medium   |
| D60 | An owned voice can keep every clock indefinitely with a rolling history window, so trimming never frees them       | src/engine/time/stints.ts:204 (trim)           |     – |     0 | medium   |
| D61 | A reconstructed owned stint loses the range of a write made while its owner ran backward                           | src/engine/time/stints.ts:163 (stintsBy)       |     – |     0 | low      |
| D62 | A forward rate write inherits backward-only reach when an owner reverses in the same frame                         | src/engine/time/stints.ts:333 (add)            |     7 |     2 | medium   |
| D63 | Instant spill overwrites a jump the fit already placed                                                             | src/engine/time/fit.ts:368 (settle)            |     1 |     5 | medium   |
| D64 | Conclude reports non-skippable children as skipped to the next fit                                                 | src/engine/time/fit.ts:278 (conclude)          |     1 |     5 | medium   |
| D65 | Together order makes an independent child wait for a previous child's earliest time                                | src/engine/time/fit.ts:152 (layout)            |     2 |     2 | medium   |
| D66 | A fresh session can order a new owner seek before a child seek restored from storage                               | src/engine/time/stints.ts:70 (nextOrder)       |     2 |     3 | medium   |
| D67 | Conclude moves a newly cued child's past earliest time to the current frame                                        | src/engine/time/fit.ts:158 (layout)            |     3 |     1 | low      |
| D68 | Fitting a large batch can exceed the JavaScript argument limit                                                     | src/engine/time/fit.ts:204 (rescale)           |     3 |     3 | low      |
| D69 | A very permissive finite slowdown can make a fitting child spill                                                   | src/engine/time/fit.ts:232 (rescale)           |     4 |     1 | low      |
| D70 | Restoring a sleeping voice can undo an earlier wake at the same mix time                                           | src/engine/time/stints.ts:453 (undozed)        |     4 |     4 | medium   |
| D71 | A paused mix can retain every voice rate write after it has dropped their frames                                   | src/engine/time/stints.ts:294 (trim)           |     5 |     1 | medium   |
| D72 | A finite fit can be rejected when the shortest layout exactly matches the budget                                   | src/engine/time/fit.ts:215 (rescale)           |     6 |     1 | low      |
| D73 | A parent seek during sleep can undo a child's rate write before it wakes                                           | src/engine/time/span-clock.ts:22 (unfit)       |     6 |     1 | medium   |
| D74 | Ballast is accepted on a nested span even though no fit can honor it                                               | src/engine/time/fit.ts:126 (plannedLength)     |     7 |     1 | low      |
| D75 | An empty plan reports a spill once a waiting span is past budget                                                   | src/engine/time/fit.ts:171 (fits)              |     7 |     1 | low      |
| D76 | Waking a rate change redates an earlier seek made while awake                                                      | src/engine/time/stints.ts:443 (wokeStints)     |     8 |     1 | low      |
| D77 | Refitting a staggered span moves a successor later even when its predecessor plays at the same rate                | src/engine/time/fit.ts:152 (layout)            |     8 |     1 | medium   |
