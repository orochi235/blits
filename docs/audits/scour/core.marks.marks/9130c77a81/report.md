# core.marks.marks: saturation

Repeated blind reviews of the area `core.marks.marks` (4 files, 781 lines) at the frozen commit
`9130c77a81`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Stopped: D58 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.28. `skulkr scour report core.marks.marks` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        6 |   3 |        7 |   7 |   0 |          – |      – |        – | $0.51 |    $0.07 |     2.8 |
|   2 | codex  |        7 |   3 |       11 |   8 |   3 |       16.3 |    5.3 |    32.7% | $0.54 |    $0.10 |     3.4 |
|   3 | codex  |       10 |   5 |       17 |  12 |   3 |       33.0 |   16.0 |    40.0% | $0.57 |    $0.10 |     3.4 |
|   4 | codex  |       10 |   4 |       21 |  12 |   5 |       31.8 |   10.8 |    27.6% | $0.67 |    $0.11 |     4.1 |
|   5 | codex  |        8 |   3 |       24 |  13 |   5 |       37.5 |   13.5 |    26.0% | $0.66 |    $0.12 |     3.4 |
|   6 | codex  |        6 |   0 |       26 |  14 |   5 |       42.3 |   16.3 |    25.5% | $0.56 |    $0.13 |     2.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        13 |       46 |       64.5 |   18.5 |    19.9% |       – |
| all sources | Chao2     |        13 |       46 |        6.0 |   18.5 |    19.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                          | where                                         | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------|-----------------------------------------------|------:|------:|----------|
| D1  | An open arc can start its exit clock before release                                                             | src/engine/marks/arcs.ts:149 (cueArc)         |     – |     0 | high     |
| D2  | Cueing an arc wakes observers before its children are installed                                                 | src/engine/marks/arcs.ts:144 (cueArc)         |     – |     0 | medium   |
| D3  | A rejected arc part leaves a partially cued arc behind                                                          | src/engine/marks/arcs.ts:162 (cueArc)         |     – |     0 | medium   |
| D4  | An empty part array fades through a silent part                                                                 | src/engine/marks/arcs.ts:140 (cueArc)         |     – |     0 | low      |
| D5  | Arc end marks ignore a fade scheduled during the exit                                                           | src/engine/marks/arcs.ts:240 (arcMark)        |     – |     0 | medium   |
| D6  | A fade scheduled after a voice naturally ends overrides its earlier out and end marks                           | src/engine/marks/marks.ts:178 (markOf)        |     – |     0 | medium   |
| D7  | A child playing backward through its owner can advertise a forward-only inner mark                              | src/engine/marks/marks.ts:219 (insideOf)      |     – |     0 | medium   |
| D8  | An arc can resolve played true during its hold and then be cut short                                            | src/engine/marks/arcs.ts:208 (settleArcs)     |     – |     0 | medium   |
| D9  | A voice can advertise full fade-in after it has already been cut off                                            | src/engine/marks/marks.ts:170 (markOf)        |     – |     0 | low      |
| D10 | A durationless arc part collapses to zero instead of playing indefinitely                                       | src/engine/marks/arcs.ts:98 (lengthOf)        |     – |     0 | medium   |
| D11 | An arc cannot show a discarded part after a backward handle seek                                                | src/engine/marks/arcs.ts:216 (settleArcs)     |     1 |     1 | medium   |
| D12 | A fade during exit produces different arc end times at different frame rates                                    | src/engine/marks/arcs.ts:198 (settleArcs)     |     – |     0 | medium   |
| D13 | Fading an arc during its hold can still play the exit                                                           | src/engine/marks/arcs.ts:77 (arcShare)        |     – |     0 | medium   |
| D14 | A wide transport mark query can throw when one mix returns too many marks                                       | src/engine/marks/marks.ts:54 (listedAll)      |     – |     0 | low      |
| D15 | An arc part advertises named marks that occur after the part leaves                                             | src/engine/marks/marks.ts:230 (insideOf)      |     – |     0 | medium   |
| D16 | Named marks disappear from an infinite-duration patch's first pass                                              | src/engine/marks/marks.ts:227 (insideOf)      |     – |     0 | low      |
| D17 | A long explicit fade can make the arc report an end time after it actually retires.                             | src/engine/marks/arcs.ts:205 (settleArcs)     |     – |     0 | medium   |
| D18 | A delayed arc can be left partially cued when its enter uses replaces                                           | src/engine/marks/arc-cue.ts:87 (cueArc)       |     1 |     3 | medium   |
| D19 | An arc reports an in mark after it has already been cut                                                         | src/engine/marks/arcs.ts:195 (arcMark)        |     – |     0 | medium   |
| D20 | A fade ending exactly at an arc's natural end reports played false                                              | src/engine/marks/arcs.ts:175 (retireArc)      |     – |     0 | medium   |
| D21 | A finite voice predicts a fully-in mark after its natural fade starts                                           | src/engine/marks/marks.ts:102 (inOf)          |     – |     0 | medium   |
| D22 | A zero-duration fade scheduled after an arc ends can delay its retirement                                       | src/engine/marks/arcs.ts:130 (settleArcs)     |     – |     0 | medium   |
| D23 | Retiming a fading arc can bring back the exit the fade skipped                                                  | src/engine/marks/arcs.ts:44 (cutsHold)        |     – |     0 | medium   |
| D24 | Arc parts with a known cutoff still book hits after it                                                          | src/engine/marks/marks.ts:78 (markOf)         |     – |     0 | medium   |
| D25 | A forward voice that freezes only before its start predicts a fade it cannot reach                              | src/engine/marks/marks.ts:97 (outrunsFade)    |     – |     0 | medium   |
| D26 | A mix lists scored announcements from a dropped transport member                                                | src/engine/marks/listed.ts:11 (listed)        |     – |     0 | medium   |
| D27 | A motion in an incoming arc part cannot supply its half of the crossfade before the boundary                    | src/engine/marks/arc-cue.ts:82 (cueArc)       |     – |     0 | medium   |
| D28 | Releasing after a backward handle seek can leave the exit on the old schedule                                   | src/engine/marks/arcs.ts:115 (release)        |     – |     0 | medium   |
| D29 | A future arc can throw after its owner has already been cued                                                    | src/engine/marks/arc-cue.ts:87 (cueArc)       |     1 |     1 | medium   |
| D30 | A final arc part publishes marks past the lifetime of the arc                                                   | src/engine/marks/arcs.ts:163 (partEnd)        |     – |     0 | medium   |
| D31 | A last-frame freeze on the opposite edge makes a scheduled fade start after the voice should have ended         | src/engine/marks/marks.ts:97 (outrunsFade)    |     – |     0 | medium   |
| D32 | A voice can list full fade-in after its natural fade has already begun                                          | src/engine/marks/marks.ts:102 (inOf)          |     – |     0 | medium   |
| D33 | An arc lists a full fade-in after it has been cut                                                               | src/engine/marks/arcs.ts:195 (arcMark)        |     – |     0 | medium   |
| D34 | A dropped mix's named announcement still appears in a sibling mix's marks                                       | src/engine/marks/listed.ts:12 (listed)        |     – |     0 | medium   |
| D35 | An arc can retire late when a frame crosses its end and a later instant fade                                    | src/engine/marks/arcs.ts:172 (retireArc)      |     – |     0 | medium   |
| D36 | Pausing an arc during its exit fade can switch its pose back to active                                          | src/engine/marks/arcs.ts:44 (cutsHold)        |     – |     0 | medium   |
| D37 | Anchoring an arc's in mark places the start without allowing time for enter                                     | src/engine/marks/arc-cue.ts:98 (cueArc)       |     – |     0 | medium   |
| D38 | A reached inner mark is replaced with a different timestamp after a rate change                                 | src/engine/marks/marks.ts:135 (insideOf)      |     2 |     2 | medium   |
| D39 | Returning to normal motion mid-blend cannot restore an arc part retired under reduced motion                    | src/engine/marks/arcs.ts:144 (settleArcs)     |     – |     0 | low      |
| D40 | An arc retired by an ancestor still lists later coast and out marks                                             | src/engine/marks/arcs.ts:204 (arcMark)        |     – |     0 | medium   |
| D41 | A fade ending exactly at the arc's natural end resolves played as false                                         | src/engine/marks/arcs.ts:175 (retireArc)      |     – |     0 | low      |
| D42 | A fade started during enter can switch the arc to active before the fade ends.                                  | src/engine/marks/arcs.ts:52 (heldOf)          |     6 |     1 | medium   |
| D43 | Arc parts omit known end marks until retirement.                                                                | src/engine/marks/marks.ts:77 (markOf)         |     – |     0 | medium   |
| D44 | Reversing a fade before full weight leaves the in mark at its original time.                                    | src/engine/marks/marks.ts:102 (inOf)          |     – |     0 | medium   |
| D45 | A nested voice running forward through two reversals reports the wrong custom mark time.                        | src/engine/marks/marks.ts:141 (insideOf)      |     – |     0 | medium   |
| D46 | Pausing an arc after its enter has finished moves its in mark, which has already been reached                   | src/engine/marks/arcs.ts:217 (arcMark)        |     1 |     1 | medium   |
| D47 | When a fade is scheduled during an arc's hold, the arc's marks at first still list an exit that will never play | src/engine/marks/arcs.ts:172 (partEnd)        |     – |     0 | medium   |
| D48 | A voice cued with an arc handle as its owner is muted without any error                                         | src/engine/marks/arcs.ts:109 (arcShare)       |     – |     0 | medium   |
| D49 | When a backward voice reverses and then crosses a named mark going forward, that mark is never listed           | src/engine/marks/marks.ts:162 (insideOf)      |     – |     0 | medium   |
| D50 | Reduced motion rewrites the in mark of a voice that has already finished                                        | src/engine/marks/marks.ts:113 (fullIn)        |     – |     0 | medium   |
| D51 | An arc cued with a start past its end can retire before its own start                                           | src/engine/marks/arcs.ts:190 (retireArc)      |     – |     0 | medium   |
| D52 | A reversed arc can stay live forever after all its output has gone silent                                       | src/engine/marks/arcs.ts:155 (settleArcs)     |     6 |     1 | medium   |
| D53 | Under reduced motion, an arc keeps advertising inner marks after its parts stop contributing                    | src/engine/marks/arcs.ts:181 (partEnd)        |     3 |     2 | medium   |
| D54 | A child keeps reporting a scheduled out mark after its owner has already removed it                             | src/engine/marks/marks.ts:83 (markOf)         |     – |     0 | medium   |
| D55 | An arc part's end mark shifts to a different time when a single frame crosses the whole arc                     | src/engine/marks/marks.ts:94 (markOf)         |     1 |     3 | medium   |
| D56 | An active part with zero hold lists marks although it never plays                                               | src/engine/marks/arcs.ts:189 (partEnd)        |     1 |     1 | low      |
| D57 | An early fade hides later marks of the part that keeps playing                                                  | src/engine/marks/arcs.ts:188 (partEnd)        |     1 |     3 | medium   |
| D58 | Pausing an arc during its exit moves its already reached coast and out marks                                    | src/engine/marks/arcs.ts:222 (arcMark)        |     2 |     5 | medium   |
| D59 | Preparing a later announcement window can still leave it unreadable                                             | src/engine/marks/listed.ts:72 (announcements) |     2 |     3 | medium   |
| D60 | An arc child has a predictable end but no predictable out mark                                                  | src/engine/marks/marks.ts:89 (markOf)         |     2 |     2 | medium   |
| D61 | Arc replacement preflight accepts a child that starts on a backward parent clock                                | src/engine/marks/arc-cue.ts:104 (cueArc)      |     3 |     1 | medium   |
| D62 | Arc marks predict no departure when a reversing arc is heading back to its start                                | src/engine/marks/arcs.ts:242 (arcMark)        |     3 |     4 | medium   |
| D63 | A compacted private announcement can block mark queries on another mix                                          | src/engine/marks/listed.ts:13 (listed)        |     3 |     1 | low      |
| D64 | A backdated fade can pick the wrong arc part after a rate change                                                | src/engine/marks/arcs.ts:57 (arcFadePart)     |     3 |     2 | medium   |
| D65 | An arc part's end mark moves to its owner's end after retirement under history                                  | src/engine/marks/marks.ts:94 (markOf)         |     3 |     1 | medium   |
| D66 | A refused replacement part leaves its arc cued when the mix is asleep                                           | src/engine/marks/arc-cue.ts:86 (cueArc)       |     4 |     3 | medium   |
| D67 | An arc release is backdated when the mix is asleep                                                              | src/engine/marks/arcs.ts:126 (release)        |     4 |     1 | medium   |
| D68 | A voice canceled before its cue still advertises a start                                                        | src/engine/marks/marks.ts:57 (markOf)         |     4 |     1 | medium   |
| D69 | An arc can cross its natural end between frames and keep playing                                                | src/engine/marks/arcs.ts:162 (settleArcs)     |     4 |     1 | medium   |
| D70 | A custom mark reached after a voice turns forward is dropped from the marks after a later speed change          | src/engine/marks/marks.ts:199 (insideOf)      |     5 |     2 | medium   |
| D71 | A scheduled fade gives the enter part one end time before it starts and a different end time after              | src/engine/marks/arcs.ts:188 (partEnd)        |     5 |     1 | medium   |
| D72 | Pausing a frozen voice after its last pass removes its coast mark                                               | src/engine/marks/marks.ts:236 (coastOf)       |     5 |     1 | medium   |
