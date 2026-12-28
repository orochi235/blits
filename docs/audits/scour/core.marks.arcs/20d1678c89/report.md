# core.marks.arcs: saturation

Repeated blind reviews of the area `core.marks.arcs` (3 files, 790 lines) at the frozen commit
`20d1678c89`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D88 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.33. `skulkr ledger report core.marks.arcs` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.37 |    $0.09 |     2.4 |
|   2 | codex  |        4 |   4 |        8 |   8 |   0 |       22.0 |   14.0 |    77.8% | $0.33 |    $0.09 |     2.2 |
|   3 | codex  |        7 |   4 |       12 |   9 |   3 |       21.0 |    9.0 |    45.0% | $0.53 |    $0.10 |     3.0 |
|   4 | codex  |        3 |   1 |       13 |   9 |   3 |       23.1 |   10.1 |    40.9% | $0.36 |    $0.12 |     2.0 |
|   5 | codex  |        8 |   5 |       18 |  12 |   4 |       32.4 |   14.4 |    39.6% | $0.55 |    $0.12 |     3.8 |
|   6 | codex  |        3 |   1 |       19 |  13 |   3 |       42.5 |   23.5 |    41.0% | $0.34 |    $0.13 |     2.0 |
|   7 | codex  |        3 |   0 |       19 |  12 |   4 |       34.4 |   15.4 |    33.8% | $0.27 |    $0.14 |     1.7 |
|   8 | codex  |        4 |   4 |       23 |  16 |   4 |       51.0 |   28.0 |    41.5% | $0.56 |    $0.14 |     3.7 |
|   9 | codex  |        4 |   1 |       24 |  14 |   7 |       36.4 |   12.4 |    31.1% | $0.45 |    $0.16 |     3.0 |
|  10 | codex  |        5 |   2 |       26 |  16 |   4 |       54.8 |   28.8 |    33.7% | $0.52 |    $0.16 |     3.3 |
|  11 | codex  |        5 |   1 |       27 |  16 |   5 |       50.3 |   23.3 |    30.1% | $0.45 |    $0.18 |     3.2 |
|  12 | codex  |        5 |   1 |       28 |  16 |   6 |       47.6 |   19.6 |    27.2% | $0.48 |    $0.19 |     2.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        9 |       12.2 |    3.2 |    13.9% |       – |
| all sources | Chao2     |        28 |       83 |       12.0 |   33.2 |    20.9% |       – |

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
| D11 | An arc cannot show a discarded part after a backward handle seek                                                | src/engine/marks/arcs.ts:216 (settleArcs)     |     – |     0 | medium   |
| D12 | A fade during exit produces different arc end times at different frame rates                                    | src/engine/marks/arcs.ts:198 (settleArcs)     |     – |     0 | medium   |
| D13 | Fading an arc during its hold can still play the exit                                                           | src/engine/marks/arcs.ts:77 (arcShare)        |     – |     0 | medium   |
| D14 | A wide transport mark query can throw when one mix returns too many marks                                       | src/engine/marks/marks.ts:54 (listedAll)      |     – |     0 | low      |
| D15 | An arc part advertises named marks that occur after the part leaves                                             | src/engine/marks/marks.ts:230 (insideOf)      |     – |     0 | medium   |
| D16 | Named marks disappear from an infinite-duration patch's first pass                                              | src/engine/marks/marks.ts:227 (insideOf)      |     – |     0 | low      |
| D17 | A long explicit fade can make the arc report an end time after it actually retires.                             | src/engine/marks/arcs.ts:205 (settleArcs)     |     – |     0 | medium   |
| D18 | A delayed arc can be left partially cued when its enter uses replaces                                           | src/engine/marks/arc-cue.ts:87 (cueArc)       |     – |     0 | medium   |
| D19 | An arc reports an in mark after it has already been cut                                                         | src/engine/marks/arcs.ts:195 (arcMark)        |     – |     0 | medium   |
| D20 | A fade ending exactly at an arc's natural end reports played false                                              | src/engine/marks/arcs.ts:175 (retireArc)      |     – |     0 | medium   |
| D21 | A finite voice predicts a fully-in mark after its natural fade starts                                           | src/engine/marks/marks.ts:102 (inOf)          |     – |     0 | medium   |
| D22 | A zero-duration fade scheduled after an arc ends can delay its retirement                                       | src/engine/marks/arcs.ts:130 (settleArcs)     |     – |     0 | medium   |
| D23 | Retiming a fading arc can bring back the exit the fade skipped                                                  | src/engine/marks/arcs.ts:44 (cutsHold)        |     – |     0 | medium   |
| D24 | Arc parts with a known cutoff still book hits after it                                                          | src/engine/marks/marks.ts:78 (markOf)         |     – |     0 | medium   |
| D25 | A forward voice that freezes only before its start predicts a fade it cannot reach                              | src/engine/marks/marks.ts:97 (outrunsFade)    |     – |     0 | medium   |
| D26 | A motion in an incoming arc part cannot supply its half of the crossfade before the boundary                    | src/engine/marks/arc-cue.ts:82 (cueArc)       |     – |     0 | medium   |
| D27 | Releasing after a backward handle seek can leave the exit on the old schedule                                   | src/engine/marks/arcs.ts:115 (release)        |     – |     0 | medium   |
| D28 | A future arc can throw after its owner has already been cued                                                    | src/engine/marks/arc-cue.ts:87 (cueArc)       |     – |     0 | medium   |
| D29 | A final arc part publishes marks past the lifetime of the arc                                                   | src/engine/marks/arcs.ts:163 (partEnd)        |     – |     0 | medium   |
| D30 | A last-frame freeze on the opposite edge makes a scheduled fade start after the voice should have ended         | src/engine/marks/marks.ts:97 (outrunsFade)    |     – |     0 | medium   |
| D31 | A voice can list full fade-in after its natural fade has already begun                                          | src/engine/marks/marks.ts:102 (inOf)          |     – |     0 | medium   |
| D32 | An arc lists a full fade-in after it has been cut                                                               | src/engine/marks/arcs.ts:195 (arcMark)        |     – |     0 | medium   |
| D33 | An arc can retire late when a frame crosses its end and a later instant fade                                    | src/engine/marks/arcs.ts:172 (retireArc)      |     – |     0 | medium   |
| D34 | Pausing an arc during its exit fade can switch its pose back to active                                          | src/engine/marks/arcs.ts:44 (cutsHold)        |     – |     0 | medium   |
| D35 | Anchoring an arc's in mark places the start without allowing time for enter                                     | src/engine/marks/arc-cue.ts:98 (cueArc)       |     – |     0 | medium   |
| D36 | A reached inner mark is replaced with a different timestamp after a rate change                                 | src/engine/marks/marks.ts:135 (insideOf)      |     – |     0 | medium   |
| D37 | Returning to normal motion mid-blend cannot restore an arc part retired under reduced motion                    | src/engine/marks/arcs.ts:144 (settleArcs)     |     – |     0 | low      |
| D38 | An arc retired by an ancestor still lists later coast and out marks                                             | src/engine/marks/arcs.ts:204 (arcMark)        |     – |     0 | medium   |
| D39 | A fade ending exactly at the arc's natural end resolves played as false                                         | src/engine/marks/arcs.ts:175 (retireArc)      |     – |     0 | low      |
| D40 | A fade started during enter can switch the arc to active before the fade ends.                                  | src/engine/marks/arcs.ts:52 (heldOf)          |     – |     0 | medium   |
| D41 | Arc parts omit known end marks until retirement.                                                                | src/engine/marks/marks.ts:77 (markOf)         |     – |     0 | medium   |
| D42 | Reversing a fade before full weight leaves the in mark at its original time.                                    | src/engine/marks/marks.ts:102 (inOf)          |     – |     0 | medium   |
| D43 | A nested voice running forward through two reversals reports the wrong custom mark time.                        | src/engine/marks/marks.ts:141 (insideOf)      |     – |     0 | medium   |
| D44 | Pausing an arc after its enter has finished moves its in mark, which has already been reached                   | src/engine/marks/arcs.ts:217 (arcMark)        |     – |     0 | medium   |
| D45 | When a fade is scheduled during an arc's hold, the arc's marks at first still list an exit that will never play | src/engine/marks/arcs.ts:172 (partEnd)        |     – |     0 | medium   |
| D46 | A voice cued with an arc handle as its owner is muted without any error                                         | src/engine/marks/arcs.ts:109 (arcShare)       |     – |     0 | medium   |
| D47 | When a backward voice reverses and then crosses a named mark going forward, that mark is never listed           | src/engine/marks/marks.ts:162 (insideOf)      |     – |     0 | medium   |
| D48 | Reduced motion rewrites the in mark of a voice that has already finished                                        | src/engine/marks/marks.ts:113 (fullIn)        |     – |     0 | medium   |
| D49 | An arc cued with a start past its end can retire before its own start                                           | src/engine/marks/arcs.ts:190 (retireArc)      |     – |     0 | medium   |
| D50 | A reversed arc can stay live forever after all its output has gone silent                                       | src/engine/marks/arcs.ts:155 (settleArcs)     |     – |     0 | medium   |
| D51 | Under reduced motion, an arc keeps advertising inner marks after its parts stop contributing                    | src/engine/marks/arcs.ts:181 (partEnd)        |     – |     0 | medium   |
| D52 | A child keeps reporting a scheduled out mark after its owner has already removed it                             | src/engine/marks/marks.ts:83 (markOf)         |     – |     0 | medium   |
| D53 | An arc part's end mark shifts to a different time when a single frame crosses the whole arc                     | src/engine/marks/marks.ts:94 (markOf)         |     – |     0 | medium   |
| D54 | An active part with zero hold lists marks although it never plays                                               | src/engine/marks/arcs.ts:189 (partEnd)        |     – |     0 | low      |
| D55 | An early fade hides later marks of the part that keeps playing                                                  | src/engine/marks/arcs.ts:188 (partEnd)        |     – |     0 | medium   |
| D56 | Pausing an arc during its exit moves its already reached coast and out marks                                    | src/engine/marks/arcs.ts:222 (arcMark)        |     – |     0 | medium   |
| D57 | An arc child has a predictable end but no predictable out mark                                                  | src/engine/marks/marks.ts:89 (markOf)         |     – |     0 | medium   |
| D58 | Arc replacement preflight accepts a child that starts on a backward parent clock                                | src/engine/marks/arc-cue.ts:104 (cueArc)      |     – |     0 | medium   |
| D59 | Arc marks predict no departure when a reversing arc is heading back to its start                                | src/engine/marks/arcs.ts:242 (arcMark)        |     – |     0 | medium   |
| D60 | A backdated fade can pick the wrong arc part after a rate change                                                | src/engine/marks/arcs.ts:57 (arcFadePart)     |     – |     0 | medium   |
| D61 | An arc part's end mark moves to its owner's end after retirement under history                                  | src/engine/marks/marks.ts:94 (markOf)         |     – |     0 | medium   |
| D62 | A refused replacement part leaves its arc cued when the mix is asleep                                           | src/engine/marks/arc-cue.ts:86 (cueArc)       |     – |     0 | medium   |
| D63 | An arc release is backdated when the mix is asleep                                                              | src/engine/marks/arcs.ts:126 (release)        |     – |     0 | medium   |
| D64 | A voice canceled before its cue still advertises a start                                                        | src/engine/marks/marks.ts:57 (markOf)         |     – |     0 | medium   |
| D65 | An arc can cross its natural end between frames and keep playing                                                | src/engine/marks/arcs.ts:162 (settleArcs)     |     – |     0 | medium   |
| D66 | A custom mark reached after a voice turns forward is dropped from the marks after a later speed change          | src/engine/marks/marks.ts:199 (insideOf)      |     – |     0 | medium   |
| D67 | A scheduled fade gives the enter part one end time before it starts and a different end time after              | src/engine/marks/arcs.ts:188 (partEnd)        |     – |     0 | medium   |
| D68 | Pausing a frozen voice after its last pass removes its coast mark                                               | src/engine/marks/marks.ts:236 (coastOf)       |     – |     0 | medium   |
| D69 | Fading an arc during its enter-to-active blend jumps to a different pose                                        | src/engine/marks/arcs.ts:45 (playingSegments) |     1 |     1 | medium   |
| D70 | An arc running in reverse can cross its start between frames and then play again                                | src/engine/marks/arcs.ts:184 (settleArcs)     |     1 |     2 | medium   |
| D71 | Turning a voice backward erases a custom mark it already reached going forward                                  | src/engine/marks/marks.ts:240 (insideOf)      |     1 |     5 | medium   |
| D72 | Reduced motion can erase a mark already reached in an earlier arc blend                                         | src/engine/marks/arcs.ts:219 (partEnd)        |     1 |     1 | medium   |
| D73 | A throwing reduced-motion callback can leave a partially cued arc                                               | src/engine/marks/arc-cue.ts:139 (cueArc)      |     2 |     1 | medium   |
| D74 | A backdated fade can select an arc part that has already left                                                   | src/engine/marks/arcs.ts:66 (arcFadePart)     |     2 |     4 | medium   |
| D75 | Arc part marks use stale reduced-motion settings between frames                                                 | src/engine/marks/arcs.ts:219 (partEnd)        |     2 |     3 | medium   |
| D76 | Named marks can be listed beyond a scheduled owner fade                                                         | src/engine/marks/marks.ts:249 (insideOf)      |     2 |     1 | medium   |
| D77 | An arc's end mark misses a programmed turn that takes the arc back through its start                            | src/engine/marks/arcs.ts:279 (arcMark)        |     3 |     1 | medium   |
| D78 | A coarse sync can report a fade completion after the arc already ran back to its start                          | src/engine/marks/arcs.ts:227 (retireArc)      |     3 |     2 | medium   |
| D79 | A throwing replacement velocity callback leaves an arc installed after its cue fails                            | src/engine/marks/arc-cue.ts:134 (cueArc)      |     3 |     2 | medium   |
| D80 | A reversing arc can publish an in mark after its end                                                            | src/engine/marks/arcs.ts:269 (arcMark)        |     3 |     1 | medium   |
| D81 | Reversing or seeking a live arc back can leave its earlier parts silent                                         | src/engine/marks/arcs.ts:194 (settleArcs)     |     4 |     2 | medium   |
| D82 | When an arc has no active part, an explicitly shortened enter keeps animating during the hold                   | src/engine/marks/arcs.ts:30 (segments)        |     5 |     1 | medium   |
| D83 | Canceling an unplaced cue hides its recorded end mark                                                           | src/engine/marks/marks.ts:87 (markOf)         |     5 |     1 | medium   |
| D84 | An arc reports a scheduled out mark later than its predicted backward end                                       | src/engine/marks/arcs.ts:275 (arcMark)        |     5 |     1 | medium   |
| D85 | A backward arc stays live when a rate ramp stops exactly at zero                                                | src/engine/marks/arcs.ts:183 (settleArcs)     |     5 |     1 | medium   |
| D86 | Releasing a paused arc can backdate its completion to the time it was paused                                    | src/engine/marks/arcs.ts:146 (release)        |     5 |     1 | medium   |
| D87 | An arc part can survive its retirement boundary when a single frame skips over a clock turn                     | src/engine/marks/arcs.ts:200 (settleArcs)     |     6 |     1 | medium   |
| D88 | Fading an arc can switch it to an exit part that has zero visibility                                            | src/engine/marks/arcs.ts:96 (shownPart)       |     8 |     5 | medium   |
| D89 | An open arc keeps an unbounded log of reduced-motion changes                                                    | src/engine/marks/arcs.ts:227 (settleArcs)     |     8 |     5 | medium   |
| D90 | An arc part that cannot play can still take out the voice it replaces                                           | src/engine/marks/arc-cue.ts:120 (cueArc)      |     8 |     5 | medium   |
| D91 | Marks publish a start for a pending arc whose scheduled fade cancels it before it starts                        | src/engine/marks/marks.ts:51 (listedMarkOf)   |     8 |     2 | medium   |
| D92 | A child can date a named mark before its first forward crossing when its owner turns forward                    | src/engine/marks/marks.ts:329 (insideOf)      |     9 |     1 | medium   |
| D93 | A fade scheduled after a reversing arc leaves a part moves that part's already-passed handoff mark              | src/engine/marks/arcs.ts:314 (partEnd)        |    10 |     1 | medium   |
| D94 | A custom mark reached after a voice turns forward disappears from the marks on the next reversal                | src/engine/marks/marks.ts:353 (markStart)     |    10 |     2 | medium   |
| D95 | A voice that starts backward can move a custom mark it already reached to a later crossing                      | src/engine/marks/marks.ts:330 (insideOf)      |    11 |     1 | medium   |
| D96 | A staggered enter keeps moving during the hold when the arc has no active part                                  | src/engine/marks/arcs.ts:61 (stopOf)          |    12 |     1 | medium   |
