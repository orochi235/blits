# core.marks.listed: saturation

Repeated blind reviews of the area `core.marks.listed` (5 files, 777 lines) at the frozen commit
`20d1678c89`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D36 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.39. `skulkr ledger report core.marks.listed` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   3 |        3 |   3 |   0 |          – |      – |        – | $0.34 |    $0.11 |     2.2 |
|   2 | codex  |        3 |   0 |        3 |   0 |   3 |        3.0 |    0.0 |     0.0% | $0.35 |    $0.23 |     2.1 |
|   3 | codex  |        4 |   2 |        5 |   2 |   1 |        5.3 |    0.3 |    13.3% | $0.34 |    $0.21 |     2.0 |
|   4 | codex  |        2 |   0 |        5 |   2 |   0 |        5.8 |    0.8 |    10.0% | $0.33 |    $0.27 |     2.0 |
|   5 | codex  |        5 |   5 |       10 |   7 |   0 |       26.8 |   16.8 |    38.0% | $0.51 |    $0.19 |     3.6 |
|   6 | codex  |        3 |   2 |       12 |   8 |   1 |       23.7 |   11.7 |    38.1% | $0.46 |    $0.20 |     3.3 |
|   7 | codex  |        5 |   3 |       15 |  10 |   1 |       34.3 |   19.3 |    38.7% | $0.58 |    $0.19 |     4.0 |
|   8 | codex  |        5 |   1 |       16 |   9 |   2 |       33.7 |   17.7 |    28.2% | $0.63 |    $0.22 |     4.7 |
|   9 | codex  |        5 |   1 |       17 |   8 |   3 |       26.5 |    9.5 |    20.9% | $0.52 |    $0.24 |     3.5 |
|  10 | codex  |        7 |   2 |       19 |   9 |   3 |       31.1 |   12.1 |    20.0% | $0.56 |    $0.24 |     3.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       14 |       20.8 |    6.8 |    19.9% |       – |
| all sources | Chao2     |        13 |       23 |       10.0 |   15.4 |    18.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                             | where                                              | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------------|----------------------------------------------------|------:|------:|----------|
| D1  | Adding a child leaves its owner's indexed end and coast stale                                                      | src/engine/marks/marked.ts:51 (MarkIndex.touch)    |     – |     0 | medium   |
| D2  | Changing an owner's rate leaves its children's indexed marks stale                                                 | src/engine/marks/marked.ts:51 (MarkIndex.touch)    |     – |     0 | medium   |
| D3  | An unbounded mark query lists unreachable marks at Infinity                                                        | src/engine/marks/marked.ts:240 (walk)              |     – |     0 | low      |
| D4  | One cross-mix query can hide departed voices from later queries on their score                                     | src/engine/marks/scored.ts:53 (unhold)             |     – |     0 | medium   |
| D5  | Score version entries survive the removal of all voices and departed marks on the score                            | src/engine/marks/scored.ts:84 (scoreTouched)       |     – |     0 | low      |
| D6  | Resetting the mark index keeps a whole obsolete snapshot alive until the next query                                | src/engine/marks/marked.ts:72 (MarkIndex.reset)    |     – |     0 | medium   |
| D7  | A mix restored after a drop loses cross-mix lookup of its departed marks                                           | src/engine/marks/scored.ts:64 (scoredJoin)         |     – |     0 | medium   |
| D8  | Score membership accumulates after short-lived scored children are forgotten                                       | src/engine/marks/scored.ts:35 (hold)               |     – |     0 | medium   |
| D9  | Moving a plain owner's pending start leaves its children's indexed marks stale                                     | src/engine/marks/marked.ts:59 (MarkIndex.touch)    |     – |     0 | medium   |
| D10 | Retiming an owner leaves indexed marks stale for its retired children                                              | src/engine/marks/marked.ts:50 (MarkIndex.touch)    |     – |     0 | medium   |
| D11 | A rewind keeps obsolete score index voice lists alive after the timeline branches                                  | src/engine/marks/scored.ts:74 (scoredJoin)         |     – |     0 | low      |
| D12 | When an outer fit retimes a nested span, the mark index does not refresh the span's descendants                    | src/engine/marks/marked.ts:52 (MarkIndex.touch)    |     – |     0 | medium   |
| D13 | Changing one layer of a named show cue does not refresh the cue's indexed in mark, so it stays stale               | src/engine/marks/marked.ts:52 (MarkIndex.touch)    |     – |     0 | medium   |
| D14 | Arc part marks can stay indexed at the old blend boundary after reduced motion takes effect                        | src/engine/marks/marked.ts:140 (MarkIndex.flush)   |     – |     0 | medium   |
| D15 | A reduce callback that throws during rebuild leaves the mark index incomplete when the query is retried            | src/engine/marks/marked.ts:179 (MarkIndex.rebuild) |     – |     0 | medium   |
| D16 | A score anchor can start at the end a sleeping voice's fade had before it woke                                     | src/engine/marks/scored.ts:118 (scoreVersion)      |     – |     0 | medium   |
| D17 | A mix lists scored announcements from a dropped transport member                                                   | src/engine/marks/listed.ts:11 (listed)             |     – |     0 | medium   |
| D18 | A dropped mix's named announcement still appears in a sibling mix's marks                                          | src/engine/marks/listed.ts:12 (listed)             |     – |     0 | medium   |
| D19 | Preparing a later announcement window can still leave it unreadable                                                | src/engine/marks/listed.ts:72 (announcements)      |     – |     0 | medium   |
| D20 | A compacted private announcement can block mark queries on another mix                                             | src/engine/marks/listed.ts:13 (listed)             |     – |     0 | low      |
| D21 | A dropped mix can throw for a mark it still has in its stopped snapshot                                            | src/engine/marks/listed.ts:86 (announcements)      |     1 |     3 | medium   |
| D22 | An announcement made after a mix is dropped can create a false history miss on that dropped mix                    | src/engine/marks/listed.ts:86 (announcements)      |     1 |     4 | medium   |
| D23 | A prepared announcement made after a drop can appear in the stopped mix's marks                                    | src/engine/marks/listed.ts:112 (withLoaded)        |     1 |     3 | medium   |
| D24 | Host-time mark listings predict future voice marks using the clock the drive replaced                              | src/engine/marks/listed.ts:128 (marksOf)           |     3 |     1 | medium   |
| D25 | A prepared announcement can be plotted against the wrong pace                                                      | src/engine/marks/within.ts:36 (marksWithin)        |     3 |     1 | medium   |
| D26 | Timing can date a child's clock write to an earlier lap of its owner                                               | src/engine/marks/course.ts:178 (courseOf)          |     – |     0 | medium   |
| D27 | Replacing a child clock can erase the replaced clock's historical intervals                                        | src/engine/marks/course.ts:165 (courseOf)          |     – |     0 | medium   |
| D28 | A stepped owner remap uses its current direction to date both sides of a turn                                      | src/engine/marks/course.ts:108 (reachChild)        |     – |     0 | medium   |
| D29 | Timing substitutes a later owner ramp for the rate a finished child left at                                        | src/engine/marks/course.ts:402 (paceAt)            |     – |     0 | medium   |
| D30 | A reversing remap closes a nested owner's window at the first edge of a plateau                                    | src/engine/marks/course.ts:241 (pastStart)         |     – |     0 | medium   |
| D31 | Owned clock edits revert too early when the owner reverses across a plateau                                        | src/engine/marks/course.ts:178 (courseOf)          |     – |     0 | medium   |
| D32 | A pending child can start on a descending remap plateau that timing says it will never show on                     | src/engine/marks/course.ts:333 (firstStart)        |     – |     0 | medium   |
| D33 | A completed voice reports its host pace using later mix rate changes                                               | src/engine/marks/course.ts:350 (paceAt)            |     – |     0 | medium   |
| D34 | Timing keeps a child's written clock after its owner backs off a plateau, when the write should have been reverted | src/engine/marks/course.ts:178 (courseOf)          |     – |     0 | medium   |
| D35 | Timing misses a child that starts at the exact peak of an owner's reversing ramp                                   | src/engine/marks/course.ts:333 (firstStart)        |     – |     0 | low      |
| D36 | A mark reached on the forward half of a reversing ramp disappears after the turn                                   | src/engine/marks/stamp.ts:19 (reachOf)             |     5 |     5 | medium   |
| D37 | Announced marks move to later host times during reverse playback                                                   | src/engine/marks/listed.ts:46 (announcedMarks)     |     5 |     1 | medium   |
| D38 | Rewinding past a rate change loses the pace needed to date marks already played                                    | src/engine/marks/stamp.ts:48 (playedStamp)         |     5 |     1 | medium   |
| D39 | Dropping a mix reveals a future mark its drive would never reach                                                   | src/engine/marks/stamp.ts:21 (reachOf)             |     5 |     5 | medium   |
| D40 | Timing omits a pending child's show interval when its owner turns forward at zero                                  | src/engine/marks/course.ts:396 (firstStart)        |     5 |     2 | medium   |
| D41 | A finished child reports the outgoing speed at a remap boundary                                                    | src/engine/marks/course.ts:458 (paceAt)            |     6 |     2 | medium   |
| D42 | Reverse playback can list a voice's end before its start                                                           | src/engine/marks/stamp.ts:37 (stampOf)             |     6 |     2 | medium   |
| D43 | Timing suppresses pass length after an owner's easing window                                                       | src/engine/marks/course.ts:457 (paceAt)            |     7 |     1 | low      |
| D44 | Timing reads the forward slope of an owner's remap during reverse playback                                         | src/engine/marks/course.ts:458 (paceAt)            |     7 |     1 | low      |
| D45 | The debugger moves an announcement after a reversing ramp has played it                                            | src/engine/marks/within.ts:48 (marksWithin)        |     7 |     4 | medium   |
| D46 | An announcement can disappear when queried at its own returned timestamp                                           | src/engine/marks/listed.ts:48 (announcedMarks)     |     8 |     3 | low      |
| D47 | Expired voices remain reachable through cached score folds                                                         | src/engine/marks/scored.ts:200 (scoredCut)         |     9 |     1 | medium   |
| D48 | A reverse drive schedules an already-played mark again on the return leg                                           | src/engine/marks/stamp.ts:38 (stampOf)             |    10 |     1 | medium   |
| D49 | The debugger reports a future timestamp for an announcement it knows already played                                | src/engine/marks/within.ts:45 (marksWithin)        |    10 |     1 | low      |
