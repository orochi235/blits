# core.marks: saturation

Repeated blind reviews of the area `core.marks` (6 files, 1105 lines) at the frozen commit
`44b8f7d83e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (12.4%). The next defect should cost about $0.31. `skulkr scour report core.marks` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        9 |   9 |        9 |   9 |   0 |          – |      – |        – | $0.50 |    $0.06 |     3.8 |
|   2 | codex  |       11 |   6 |       15 |  10 |   5 |       20.0 |    5.0 |    25.0% | $0.39 |    $0.06 |     5.7 |
|   3 | codex  |        9 |   0 |       15 |   6 |   4 |       18.0 |    3.0 |    12.4% | $0.33 |    $0.08 |     2.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       15 |       18.0 |    3.0 |    12.4% |       – |
| all sources | Chao2     |         3 |       15 |        3.0 |    3.0 |    12.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                       | where                                           | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------|-------------------------------------------------|------:|------:|----------|
| D1  | An open arc can start its exit clock before release                                          | src/engine/marks/arcs.ts:149 (cueArc)           |     – |     0 | high     |
| D2  | Cueing an arc wakes observers before its children are installed                              | src/engine/marks/arcs.ts:144 (cueArc)           |     – |     0 | medium   |
| D3  | A rejected arc part leaves a partially cued arc behind                                       | src/engine/marks/arcs.ts:162 (cueArc)           |     – |     0 | medium   |
| D4  | An empty part array fades through a silent part                                              | src/engine/marks/arcs.ts:140 (cueArc)           |     – |     0 | low      |
| D5  | Arc end marks ignore a fade scheduled during the exit                                        | src/engine/marks/arcs.ts:240 (arcMark)          |     – |     0 | medium   |
| D6  | Adding a child leaves its owner's indexed end and coast stale                                | src/engine/marks/marked.ts:51 (MarkIndex.touch) |     – |     0 | medium   |
| D7  | Changing an owner's rate leaves its children's indexed marks stale                           | src/engine/marks/marked.ts:51 (MarkIndex.touch) |     1 |     3 | medium   |
| D8  | An unbounded mark query lists unreachable marks at Infinity                                  | src/engine/marks/marked.ts:240 (walk)           |     – |     0 | low      |
| D9  | A fade scheduled after a voice naturally ends overrides its earlier out and end marks        | src/engine/marks/marks.ts:178 (markOf)          |     1 |     1 | medium   |
| D10 | A child playing backward through its owner can advertise a forward-only inner mark           | src/engine/marks/marks.ts:219 (insideOf)        |     – |     0 | medium   |
| D11 | One cross-mix query can hide departed voices from later queries on their score               | src/engine/marks/scored.ts:53 (unhold)          |     – |     0 | medium   |
| D12 | Score version entries survive the removal of all voices and departed marks on the score      | src/engine/marks/scored.ts:84 (scoreTouched)    |     – |     0 | low      |
| D13 | An arc can resolve played true during its hold and then be cut short                         | src/engine/marks/arcs.ts:208 (settleArcs)       |     – |     0 | medium   |
| D14 | A voice can advertise full fade-in after it has already been cut off                         | src/engine/marks/marks.ts:170 (markOf)          |     – |     0 | low      |
| D15 | Resetting the mark index keeps a whole obsolete snapshot alive until the next query          | src/engine/marks/marked.ts:72 (MarkIndex.reset) |     – |     0 | medium   |
| D16 | A durationless arc part collapses to zero instead of playing indefinitely                    | src/engine/marks/arcs.ts:98 (lengthOf)          |     – |     0 | medium   |
| D17 | An arc cannot show a discarded part after a backward handle seek                             | src/engine/marks/arcs.ts:216 (settleArcs)       |     – |     0 | medium   |
| D18 | A fade during exit produces different arc end times at different frame rates                 | src/engine/marks/arcs.ts:198 (settleArcs)       |     – |     0 | medium   |
| D19 | Fading an arc during its hold can still play the exit                                        | src/engine/marks/arcs.ts:77 (arcShare)          |     – |     0 | medium   |
| D20 | A wide transport mark query can throw when one mix returns too many marks                    | src/engine/marks/marks.ts:54 (listedAll)        |     – |     0 | low      |
| D21 | A mix restored after a drop loses cross-mix lookup of its departed marks                     | src/engine/marks/scored.ts:64 (scoredJoin)      |     – |     0 | medium   |
| D22 | An arc part advertises named marks that occur after the part leaves                          | src/engine/marks/marks.ts:230 (insideOf)        |     1 |     3 | medium   |
| D23 | Named marks disappear from an infinite-duration patch's first pass                           | src/engine/marks/marks.ts:227 (insideOf)        |     – |     0 | low      |
| D24 | A long explicit fade can make the arc report an end time after it actually retires.          | src/engine/marks/arcs.ts:205 (settleArcs)       |     – |     0 | medium   |
| D25 | A delayed arc can be left partially cued when its enter uses replaces                        | src/engine/marks/arc-cue.ts:87 (cueArc)         |     1 |     3 | medium   |
| D26 | An arc reports an in mark after it has already been cut                                      | src/engine/marks/arcs.ts:195 (arcMark)          |     1 |     2 | medium   |
| D27 | A fade ending exactly at an arc's natural end reports played false                           | src/engine/marks/arcs.ts:175 (retireArc)        |     1 |     1 | medium   |
| D28 | A finite voice predicts a fully-in mark after its natural fade starts                        | src/engine/marks/marks.ts:102 (inOf)            |     1 |     3 | medium   |
| D29 | Score membership accumulates after short-lived scored children are forgotten                 | src/engine/marks/scored.ts:35 (hold)            |     1 |     3 | medium   |
| D30 | A zero-duration fade scheduled after an arc ends can delay its retirement                    | src/engine/marks/arcs.ts:130 (settleArcs)       |     1 |     2 | medium   |
| D31 | Retiming a fading arc can bring back the exit the fade skipped                               | src/engine/marks/arcs.ts:44 (cutsHold)          |     2 |     1 | medium   |
| D32 | Arc parts with a known cutoff still book hits after it                                       | src/engine/marks/marks.ts:78 (markOf)           |     2 |     1 | medium   |
| D33 | A forward voice that freezes only before its start predicts a fade it cannot reach           | src/engine/marks/marks.ts:97 (outrunsFade)      |     2 |     2 | medium   |
| D34 | A mix lists scored announcements from a dropped transport member                             | src/engine/marks/listed.ts:11 (listed)          |     2 |     2 | medium   |
| D35 | A motion in an incoming arc part cannot supply its half of the crossfade before the boundary | src/engine/marks/arc-cue.ts:82 (cueArc)         |     2 |     1 | medium   |
| D36 | Releasing after a backward handle seek can leave the exit on the old schedule                | src/engine/marks/arcs.ts:115 (release)          |     2 |     1 | medium   |
