# core.marks.course: saturation

Repeated blind reviews of the area `core.marks.course` (3 files, 989 lines) at the frozen commit
`ea8ecdf6b0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D38 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.61. `skulkr ledger report core.marks.course` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   3 |        3 |   3 |   0 |          – |      – |        – | $0.58 |    $0.19 |     4.2 |
|   2 | codex  |        5 |   3 |        6 |   4 |   2 |        8.0 |    2.0 |    25.0% | $0.68 |    $0.21 |     5.1 |
|   3 | codex  |        3 |   1 |        7 |   4 |   2 |        9.7 |    2.7 |    24.2% | $0.62 |    $0.27 |     4.2 |
|   4 | codex  |        4 |   0 |        7 |   3 |   1 |        8.1 |    1.1 |    16.4% | $0.51 |    $0.34 |     3.3 |
|   5 | codex  |        4 |   1 |        8 |   3 |   2 |        9.8 |    1.8 |    11.8% | $0.58 |    $0.37 |     3.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        19 |       22 |       24.9 |    2.9 |    12.7% |       – |
| all sources | Chao2     |        19 |       22 |        5.0 |    2.9 |    12.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                             | where                                              | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------------|----------------------------------------------------|------:|------:|----------|
| D1  | Adding a child leaves its owner's indexed end and coast stale                                                      | src/engine/marks/marked.ts:51 (MarkIndex.touch)    |     – |     0 | medium   |
| D2  | Changing an owner's rate leaves its children's indexed marks stale                                                 | src/engine/marks/marked.ts:51 (MarkIndex.touch)    |     – |     0 | medium   |
| D3  | An unbounded mark query lists unreachable marks at Infinity                                                        | src/engine/marks/marked.ts:240 (walk)              |     – |     0 | low      |
| D4  | Resetting the mark index keeps a whole obsolete snapshot alive until the next query                                | src/engine/marks/marked.ts:72 (MarkIndex.reset)    |     – |     0 | medium   |
| D5  | Moving a plain owner's pending start leaves its children's indexed marks stale                                     | src/engine/marks/marked.ts:59 (MarkIndex.touch)    |     – |     0 | medium   |
| D6  | Retiming an owner leaves indexed marks stale for its retired children                                              | src/engine/marks/marked.ts:50 (MarkIndex.touch)    |     – |     0 | medium   |
| D7  | When an outer fit retimes a nested span, the mark index does not refresh the span's descendants                    | src/engine/marks/marked.ts:52 (MarkIndex.touch)    |     – |     0 | medium   |
| D8  | Changing one layer of a named show cue does not refresh the cue's indexed in mark, so it stays stale               | src/engine/marks/marked.ts:52 (MarkIndex.touch)    |     – |     0 | medium   |
| D9  | Arc part marks can stay indexed at the old blend boundary after reduced motion takes effect                        | src/engine/marks/marked.ts:140 (MarkIndex.flush)   |     – |     0 | medium   |
| D10 | A reduce callback that throws during rebuild leaves the mark index incomplete when the query is retried            | src/engine/marks/marked.ts:179 (MarkIndex.rebuild) |     – |     0 | medium   |
| D11 | Releasing an arc leaves marks cached past its new end for nested voices                                            | src/engine/marks/marked.ts:77 (MarkIndex.touch)    |     – |     0 | medium   |
| D12 | Removing an arc's exit can leave its active part's cached end at the old handoff                                   | src/engine/marks/marked.ts:70 (MarkIndex.touch)    |     – |     0 | medium   |
| D13 | A reducer that reads marks recurses even on an empty mix                                                           | src/engine/marks/marked.ts:193 (MarkIndex.flush)   |     – |     0 | medium   |
| D14 | A mark read inside the reduction callback during a rebuild can see an unfinished mark index                        | src/engine/marks/marked.ts:247 (rebuild)           |     – |     0 | medium   |
| D15 | A delayed arc can be left partially cued when its enter uses replaces                                              | src/engine/marks/arc-cue.ts:87 (cueArc)            |     – |     0 | medium   |
| D16 | A motion in an incoming arc part cannot supply its half of the crossfade before the boundary                       | src/engine/marks/arc-cue.ts:82 (cueArc)            |     – |     0 | medium   |
| D17 | A future arc can throw after its owner has already been cued                                                       | src/engine/marks/arc-cue.ts:87 (cueArc)            |     – |     0 | medium   |
| D18 | Anchoring an arc's in mark places the start without allowing time for enter                                        | src/engine/marks/arc-cue.ts:98 (cueArc)            |     – |     0 | medium   |
| D19 | Arc replacement preflight accepts a child that starts on a backward parent clock                                   | src/engine/marks/arc-cue.ts:104 (cueArc)           |     – |     0 | medium   |
| D20 | A refused replacement part leaves its arc cued when the mix is asleep                                              | src/engine/marks/arc-cue.ts:86 (cueArc)            |     – |     0 | medium   |
| D21 | A throwing reduced-motion callback can leave a partially cued arc                                                  | src/engine/marks/arc-cue.ts:139 (cueArc)           |     – |     0 | medium   |
| D22 | A throwing replacement velocity callback leaves an arc installed after its cue fails                               | src/engine/marks/arc-cue.ts:134 (cueArc)           |     – |     0 | medium   |
| D23 | An arc part that cannot play can still take out the voice it replaces                                              | src/engine/marks/arc-cue.ts:120 (cueArc)           |     – |     0 | medium   |
| D24 | Timing can date a child's clock write to an earlier lap of its owner                                               | src/engine/marks/course.ts:178 (courseOf)          |     – |     0 | medium   |
| D25 | Replacing a child clock can erase the replaced clock's historical intervals                                        | src/engine/marks/course.ts:165 (courseOf)          |     – |     0 | medium   |
| D26 | A stepped owner remap uses its current direction to date both sides of a turn                                      | src/engine/marks/course.ts:108 (reachChild)        |     – |     0 | medium   |
| D27 | Timing substitutes a later owner ramp for the rate a finished child left at                                        | src/engine/marks/course.ts:402 (paceAt)            |     – |     0 | medium   |
| D28 | A reversing remap closes a nested owner's window at the first edge of a plateau                                    | src/engine/marks/course.ts:241 (pastStart)         |     – |     0 | medium   |
| D29 | Owned clock edits revert too early when the owner reverses across a plateau                                        | src/engine/marks/course.ts:178 (courseOf)          |     – |     0 | medium   |
| D30 | A pending child can start on a descending remap plateau that timing says it will never show on                     | src/engine/marks/course.ts:333 (firstStart)        |     – |     0 | medium   |
| D31 | A completed voice reports its host pace using later mix rate changes                                               | src/engine/marks/course.ts:350 (paceAt)            |     – |     0 | medium   |
| D32 | Timing keeps a child's written clock after its owner backs off a plateau, when the write should have been reverted | src/engine/marks/course.ts:178 (courseOf)          |     – |     0 | medium   |
| D33 | Timing misses a child that starts at the exact peak of an owner's reversing ramp                                   | src/engine/marks/course.ts:333 (firstStart)        |     – |     0 | low      |
| D34 | Timing omits a pending child's show interval when its owner turns forward at zero                                  | src/engine/marks/course.ts:396 (firstStart)        |     – |     0 | medium   |
| D35 | A finished child reports the outgoing speed at a remap boundary                                                    | src/engine/marks/course.ts:458 (paceAt)            |     – |     0 | medium   |
| D36 | Timing suppresses pass length after an owner's easing window                                                       | src/engine/marks/course.ts:457 (paceAt)            |     – |     0 | low      |
| D37 | Timing reads the forward slope of an owner's remap during reverse playback                                         | src/engine/marks/course.ts:458 (paceAt)            |     – |     0 | low      |
| D38 | An enter skipped by the arc's initial seek still replaces a playing donor                                          | src/engine/marks/arc-cue.ts:121 (cueArc)           |     1 |     5 | medium   |
| D39 | An open arc silently drops a replacement from an exit that can still play                                          | src/engine/marks/arc-cue.ts:119 (cueArc)           |     1 |     3 | medium   |
| D40 | Timing omits the pass length when a voice leaves as its owner reaches the remap from outside                       | src/engine/marks/course.ts:486 (paceAt)            |     1 |     1 | low      |
| D41 | A replacing arc enter is refused before the first sync                                                             | src/engine/marks/arc-cue.ts:94 (cueArc)            |     2 |     2 | medium   |
| D42 | A pending voice's timing uses the mix rate at query time instead of the rate at its opening                        | src/engine/marks/course.ts:466 (paceAt)            |     2 |     4 | medium   |
| D43 | A layered cue's custom mark can place another voice but is absent from its listed marks                            | src/engine/marks/marked.ts:312 (entriesOf)         |     2 |     1 | low      |
| D44 | A permanently held voice under an eased remap has no reported pass length                                          | src/engine/marks/course.ts:485 (paceAt)            |     3 |     2 | low      |
| D45 | Invalidating the mark index for an arc retains the old entries after all voices leave                              | src/engine/marks/marked.ts:74 (MarkIndex.touch)    |     5 |     1 | low      |
