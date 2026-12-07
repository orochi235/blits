# core.marks: saturation

Repeated blind reviews of the area `core.marks` (4 files, 964 lines) at the frozen commit
`21a626ff6d`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (14.9%). The next defect should cost about $0.13. `skulkr scour report core.marks` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       16 |  16 |       16 |  16 |   0 |          – |      – |        – | $0.34 |    $0.02 |     2.9 |
|   2 | codex  |       18 |   7 |       23 |  12 |  11 |       26.3 |    3.3 |    12.5% | $0.40 |    $0.03 |     3.6 |
|   3 | codex  |       14 |   1 |       24 |  10 |   4 |       32.3 |    8.3 |    14.9% | $0.31 |    $0.04 |     2.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       24 |       32.3 |    8.3 |    14.9% |       – |
| all sources | Chao2     |         3 |       24 |        3.0 |    8.3 |    14.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                  | where                                           | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------|-------------------------------------------------|------:|------:|----------|
| D1  | An open arc can start its exit clock before release                                     | src/engine/marks/arcs.ts:149 (cueArc)           |     1 |     3 | high     |
| D2  | Cueing an arc wakes observers before its children are installed                         | src/engine/marks/arcs.ts:144 (cueArc)           |     1 |     3 | medium   |
| D3  | A rejected arc part leaves a partially cued arc behind                                  | src/engine/marks/arcs.ts:162 (cueArc)           |     1 |     3 | medium   |
| D4  | An empty part array fades through a silent part                                         | src/engine/marks/arcs.ts:140 (cueArc)           |     1 |     3 | low      |
| D5  | Arc end marks ignore a fade scheduled during the exit                                   | src/engine/marks/arcs.ts:240 (arcMark)          |     1 |     3 | medium   |
| D6  | Adding a child leaves its owner's indexed end and coast stale                           | src/engine/marks/marked.ts:51 (MarkIndex.touch) |     1 |     3 | medium   |
| D7  | Changing an owner's rate leaves its children's indexed marks stale                      | src/engine/marks/marked.ts:51 (MarkIndex.touch) |     1 |     3 | medium   |
| D8  | An unbounded mark query lists unreachable marks at Infinity                             | src/engine/marks/marked.ts:240 (walk)           |     1 |     1 | low      |
| D9  | A fade scheduled after a voice naturally ends overrides its earlier out and end marks   | src/engine/marks/marks.ts:178 (markOf)          |     1 |     3 | medium   |
| D10 | A child playing backward through its owner can advertise a forward-only inner mark      | src/engine/marks/marks.ts:219 (insideOf)        |     1 |     2 | medium   |
| D11 | One cross-mix query can hide departed voices from later queries on their score          | src/engine/marks/scored.ts:53 (unhold)          |     1 |     3 | medium   |
| D12 | Score version entries survive the removal of all voices and departed marks on the score | src/engine/marks/scored.ts:84 (scoreTouched)    |     1 |     3 | low      |
| D13 | An arc can resolve played true during its hold and then be cut short                    | src/engine/marks/arcs.ts:208 (settleArcs)       |     1 |     2 | medium   |
| D14 | A voice can advertise full fade-in after it has already been cut off                    | src/engine/marks/marks.ts:170 (markOf)          |     1 |     1 | low      |
| D15 | Resetting the mark index keeps a whole obsolete snapshot alive until the next query     | src/engine/marks/marked.ts:72 (MarkIndex.reset) |     1 |     1 | medium   |
| D16 | A durationless arc part collapses to zero instead of playing indefinitely               | src/engine/marks/arcs.ts:98 (lengthOf)          |     1 |     1 | medium   |
| D17 | An arc cannot show a discarded part after a backward handle seek                        | src/engine/marks/arcs.ts:216 (settleArcs)       |     2 |     1 | medium   |
| D18 | A fade during exit produces different arc end times at different frame rates            | src/engine/marks/arcs.ts:198 (settleArcs)       |     2 |     1 | medium   |
| D19 | Fading an arc during its hold can still play the exit                                   | src/engine/marks/arcs.ts:77 (arcShare)          |     2 |     1 | medium   |
| D20 | A wide transport mark query can throw when one mix returns too many marks               | src/engine/marks/marks.ts:54 (listedAll)        |     2 |     2 | low      |
| D21 | A mix restored after a drop loses cross-mix lookup of its departed marks                | src/engine/marks/scored.ts:64 (scoredJoin)      |     2 |     1 | medium   |
| D22 | An arc part advertises named marks that occur after the part leaves                     | src/engine/marks/marks.ts:230 (insideOf)        |     2 |     2 | medium   |
| D23 | Named marks disappear from an infinite-duration patch's first pass                      | src/engine/marks/marks.ts:227 (insideOf)        |     2 |     1 | low      |
| D24 | A long explicit fade can make the arc report an end time after it actually retires.     | src/engine/marks/arcs.ts:205 (settleArcs)       |     3 |     1 | medium   |
