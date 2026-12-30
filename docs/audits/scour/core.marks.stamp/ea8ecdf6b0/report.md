# core.marks.stamp: saturation

Repeated blind reviews of the area `core.marks.stamp` (4 files, 912 lines) at the frozen commit
`ea8ecdf6b0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D42 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.39. `skulkr ledger report core.marks.stamp` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   3 |        3 |   3 |   0 |          – |      – |        – | $0.37 |    $0.12 |     2.7 |
|   2 | codex  |        3 |   1 |        4 |   2 |   2 |        4.5 |    0.5 |    11.1% | $0.43 |    $0.20 |     3.1 |
|   3 | codex  |        3 |   0 |        4 |   1 |   1 |        4.0 |    0.0 |     5.6% | $0.50 |    $0.33 |     3.2 |
|   4 | codex  |        3 |   2 |        6 |   3 |   1 |        7.1 |    1.1 |    20.5% | $0.43 |    $0.29 |     2.6 |
|   5 | codex  |        4 |   1 |        7 |   4 |   0 |       11.8 |    4.8 |    21.4% | $0.47 |    $0.31 |     3.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        15 |       22 |       47.7 |   25.7 |    20.9% |       – |
| all sources | Chao2     |        15 |       22 |        5.0 |   25.7 |    20.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                          | where                                          | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------|------------------------------------------------|------:|------:|----------|
| D1  | A mix lists scored announcements from a dropped transport member                                | src/engine/marks/listed.ts:11 (listed)         |     – |     0 | medium   |
| D2  | A dropped mix's named announcement still appears in a sibling mix's marks                       | src/engine/marks/listed.ts:12 (listed)         |     – |     0 | medium   |
| D3  | Preparing a later announcement window can still leave it unreadable                             | src/engine/marks/listed.ts:72 (announcements)  |     – |     0 | medium   |
| D4  | A compacted private announcement can block mark queries on another mix                          | src/engine/marks/listed.ts:13 (listed)         |     – |     0 | low      |
| D5  | A dropped mix can throw for a mark it still has in its stopped snapshot                         | src/engine/marks/listed.ts:86 (announcements)  |     – |     0 | medium   |
| D6  | An announcement made after a mix is dropped can create a false history miss on that dropped mix | src/engine/marks/listed.ts:86 (announcements)  |     – |     0 | medium   |
| D7  | A prepared announcement made after a drop can appear in the stopped mix's marks                 | src/engine/marks/listed.ts:112 (withLoaded)    |     – |     0 | medium   |
| D8  | Host-time mark listings predict future voice marks using the clock the drive replaced           | src/engine/marks/listed.ts:128 (marksOf)       |     – |     0 | medium   |
| D9  | A prepared announcement can be plotted against the wrong pace                                   | src/engine/marks/within.ts:36 (marksWithin)    |     – |     0 | medium   |
| D10 | A mark reached on the forward half of a reversing ramp disappears after the turn                | src/engine/marks/stamp.ts:19 (reachOf)         |     – |     0 | medium   |
| D11 | Announced marks move to later host times during reverse playback                                | src/engine/marks/listed.ts:46 (announcedMarks) |     – |     0 | medium   |
| D12 | Rewinding past a rate change loses the pace needed to date marks already played                 | src/engine/marks/stamp.ts:48 (playedStamp)     |     – |     0 | medium   |
| D13 | Dropping a mix reveals a future mark its drive would never reach                                | src/engine/marks/stamp.ts:21 (reachOf)         |     – |     0 | medium   |
| D14 | Reverse playback can list a voice's end before its start                                        | src/engine/marks/stamp.ts:37 (stampOf)         |     – |     0 | medium   |
| D15 | The debugger moves an announcement after a reversing ramp has played it                         | src/engine/marks/within.ts:48 (marksWithin)    |     – |     0 | medium   |
| D16 | An announcement can disappear when queried at its own returned timestamp                        | src/engine/marks/listed.ts:48 (announcedMarks) |     – |     0 | low      |
| D17 | Expired voices remain reachable through cached score folds                                      | src/engine/marks/scored.ts:200 (scoredCut)     |     – |     0 | medium   |
| D18 | A reverse drive schedules an already-played mark again on the return leg                        | src/engine/marks/stamp.ts:38 (stampOf)         |     – |     0 | medium   |
| D19 | The debugger reports a future timestamp for an announcement it knows already played             | src/engine/marks/within.ts:45 (marksWithin)    |     – |     0 | low      |
| D20 | Timing truncates a fade that runs past the last pass                                            | src/engine/marks/timing.ts:180 (work)          |     – |     0 | medium   |
| D21 | Timing treats a voice frozen at opening as permanently spent                                    | src/engine/marks/timing.ts:320 (spentAt)       |     – |     0 | medium   |
| D22 | A loop override keeps the old starting elapsed for a pending voice turned backward              | src/engine/marks/timing.ts:296 (clockFor)      |     – |     0 | medium   |
| D23 | Timing omits a sibling-relative fade while its owner is ramping toward reverse.                 | src/engine/marks/timing.ts:431 (outOf)         |     – |     0 | medium   |
| D24 | Stated pass windows lose the return leg after a natural exit                                    | src/engine/marks/timing.ts:177 (work, visit)   |     – |     0 | medium   |
| D25 | Timing with a loop override can erase an explicit fade                                          | src/engine/marks/timing.ts:491 (cutAt)         |     – |     0 | medium   |
| D26 | Timing retains unbounded stagger reservations for subjects that never play                      | src/engine/marks/timing.ts:268 (delaysOf)      |     – |     0 | medium   |
| D27 | A fade scheduled after frozen passes extends the reported pass visibility                       | src/engine/marks/timing.ts:149 (work)          |     – |     0 | medium   |
| D28 | Timing uses a stale end anchor for a voice on the mix clock after its target is retimed         | src/engine/marks/timing.ts:442 (outOf)         |     – |     0 | medium   |
| D29 | Timing uses a stale start anchor after its target is retimed                                    | src/engine/marks/timing.ts:80 (work)           |     – |     0 | medium   |
| D30 | A weight write changes the loop estimate of a backward voice without changing its clock         | src/engine/marks/timing.ts:313 (clockFor)      |     – |     0 | medium   |
| D31 | A loop override inherits the original pass limit at a turn before the owner opens               | src/engine/marks/timing.ts:143 (work)          |     – |     0 | medium   |
| D32 | Timing projects a subject past its explicitly scheduled fade                                    | src/engine/marks/timing.ts:217 (work)          |     – |     0 | medium   |
| D33 | An owner's own scheduled fade cuts its reported uncut playing stretch                           | src/engine/marks/timing.ts:240 (work)          |     – |     0 | medium   |
| D34 | A reverse transport drive gives a pending child a start the clock cannot reach                  | src/engine/marks/timing.ts:95 (work)           |     – |     0 | medium   |
| D35 | Default timing extends an unnamed voice's shown stretch past a departed subject's fade          | src/engine/marks/timing.ts:244 (work)          |     – |     0 | medium   |
| D36 | Timing reports other subjects' passes when every requested subject is excluded                  | src/engine/marks/timing.ts:244 (work)          |     – |     0 | medium   |
| D37 | Timing reports a voice as showing when its entire pass is unreachable on a paused mix           | src/engine/marks/timing.ts:260 (work)          |     – |     0 | medium   |
| D38 | Timing dates future passes using the pace from before a transport reversal                      | src/engine/marks/timing.ts:260 (work)          |     – |     0 | medium   |
| D39 | Timing keeps an arc enter's stop after a scheduled fade will release it                         | src/engine/marks/timing.ts:88 (work)           |     – |     0 | medium   |
| D40 | Timing extends passes through a fade that began before any pass played                          | src/engine/marks/timing.ts:210 (count)         |     – |     0 | medium   |
| D41 | Timing substitutes a new stagger answer for a subject that already played and faded out         | src/engine/marks/timing.ts:307 (delaysOf)      |     – |     0 | medium   |
| D42 | Rewinding can invert timing's host-time stretches                                               | src/engine/marks/timing.ts:302 (work)          |     1 |     5 | medium   |
| D43 | The debugger misplots a mark announced as now on the forward leg of a drive                     | src/engine/marks/within.ts:39 (marksWithin)    |     1 |     3 | medium   |
| D44 | Timing uses the transport's current ramp rate for a cue that opens after the ramp               | src/engine/marks/timing.ts:104 (work)          |     1 |     4 | medium   |
| D45 | The debugger misplaces an announcement backdated into an active reverse drive                   | src/engine/marks/within.ts:36 (marksWithin)    |     2 |     1 | medium   |
| D46 | A dropped mix still lists voice marks that its stopped clock will never reach                   | src/engine/marks/stamp.ts:39 (stampOf)         |     4 |     1 | medium   |
| D47 | Announced marks played during a reverse drive move on the debugger plot when the drive ends     | src/engine/marks/within.ts:39 (marksWithin)    |     4 |     1 | medium   |
| D48 | A cue made while rewinding is listed as having started before it was cued                       | src/engine/marks/stamp.ts:41 (stampOf)         |     5 |     1 | medium   |
