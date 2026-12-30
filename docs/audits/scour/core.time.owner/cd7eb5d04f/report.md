# core.time.owner: saturation

Repeated blind reviews of the area `core.time.owner` (3 files, 504 lines) at the frozen commit
`cd7eb5d04f`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.92). The next defect should cost about $0.26. `skulkr ledger report core.time.owner` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.38 |    $0.19 |     2.1 |
|   2 | codex  |        2 |   1 |        3 |   2 |   1 |        3.3 |    0.3 |    25.0% | $0.37 |    $0.25 |     2.4 |
|   3 | codex  |        3 |   1 |        4 |   2 |   1 |        4.3 |    0.3 |    19.0% | $0.37 |    $0.28 |     2.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        13 |        4 |        4.5 |    0.5 |    26.4% |       – |
| all sources | Chao2     |        13 |        4 |        3.0 |    0.5 |    26.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                  | where                                          | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------------------|------------------------------------------------|------:|------:|----------|
| D1  | Frozen state can step past a voice's end after a pause and keep-state seek                                              | src/engine/time/origin.ts:78 (keptEnd)         |     – |     0 | medium   |
| D2  | An owner cued backward dates later child origins to its own start                                                       | src/engine/time/origin.ts:139 (originOf)       |     – |     0 | medium   |
| D3  | Reverse crossing history drops the backward leg of a ramp that turns forward                                            | src/engine/time/origin.ts:55 (pastRunBack)     |     – |     0 | medium   |
| D4  | Dropping an intermediate clock loses the freeze cutoff after a keep-state seek                                          | src/engine/time/origin.ts:30 (leave)           |     – |     0 | medium   |
| D5  | Resuming an owner can advance the fade of a child cued while the owner was paused.                                      | src/engine/time/origin.ts:172 (startedAt)      |     – |     0 | medium   |
| D6  | A seek can leave a stale backward crossing visible to a frozen subject.                                                 | src/engine/time/origin.ts:31 (leave)           |     – |     0 | low      |
| D7  | An owned subject freezes at the wrong time after its owner's reverse speed changes                                      | src/engine/time/origin.ts:208 (ownedRunBack)   |     – |     0 | medium   |
| D8  | A child freezing after its second pass through the end misses its final state step.                                     | src/engine/time/origin.ts:156 (origin)         |     – |     0 | medium   |
| D9  | A keep-state owner seek past a child's end drops the unprobed time before the seek.                                     | src/engine/time/origin.ts:85 (keptEnd)         |     – |     0 | medium   |
| D10 | Pausing an owner after a backward crossing hides the crossing from its frozen child.                                    | src/engine/time/origin.ts:214 (ownedRunBack)   |     – |     0 | medium   |
| D11 | Frequent owner rate writes can move an already established fade origin.                                                 | src/engine/time/origin.ts:47 (leave)           |     – |     0 | medium   |
| D12 | A keep-state seek that lands exactly on the frozen end makes the patch step again                                       | src/engine/time/origin.ts:96 (keptLocalEnd)    |     – |     0 | medium   |
| D13 | A frozen child can step to the first reverse crossing instead of the last                                               | src/engine/time/origin.ts:271 (ownedRunBack)   |     – |     0 | medium   |
| D14 | Rewinding an owned rate write hides the clock that crossed a child's stagger                                            | src/engine/time/origin.ts:247 (clockAt)        |     – |     0 | medium   |
| D15 | A voice misses the backward crossing when a ramp turns from forward to reverse                                          | src/engine/time/origin.ts:74 (ranBackOn)       |     – |     0 | medium   |
| D16 | Owned end detection misses the forward recrossing of the end during a reversing ramp                                    | src/engine/time/origin.ts:218 (crossing)       |     – |     0 | medium   |
| D17 | Freezing a child at its end ignores the backward edge of the owner's remap plateau                                      | src/engine/time/origin.ts:228 (crossing)       |     – |     0 | medium   |
| D18 | An anchor to a past mix mark shifts when its owner changes rate                                                         | src/engine/time/origin.ts:237 (ownerReading)   |     – |     0 | medium   |
| D19 | A nested owner's fade origin changes depending on whether it was probed before clock compaction                         | src/engine/time/origin.ts:314 (startedAt)      |     – |     0 | medium   |
| D20 | A kept child seek can freeze state at an earlier visit to the same owner time instead of the current one                | src/engine/time/origin.ts:91 (keptEnd)         |     – |     0 | medium   |
| D21 | An owned subject whose owner pauses at its start edge freezes at the start of that pause instead of its end             | src/engine/time/origin.ts:284 (ownedRunBack)   |     – |     0 | medium   |
| D22 | Pausing an owner can erase its child's last backward crossing                                                           | src/engine/time/origin.ts:214 (ownedRunBack)   |     – |     0 | medium   |
| D23 | A child running forward through two negative rates loses its freeze cutoff                                              | src/engine/time/origin.ts:176 (origin)         |     – |     0 | medium   |
| D24 | An owner's keep-state seek across a child's end invents an earlier freeze cutoff                                        | src/engine/time/origin.ts:176 (origin)         |     – |     0 | medium   |
| D25 | A same-frame owner seek can make a newly cued child's fade start too early                                              | src/engine/time/origin.ts:195 (ownerReadingAt) |     – |     0 | medium   |
| D26 | A keep-state seek exactly to the freeze edge loses the earlier crossing                                                 | src/engine/time/origin.ts:87 (keptEnd)         |     – |     0 | medium   |
| D27 | An owned, frozen, stateful voice loses the crossing time recorded by a keep-state seek                                  | src/engine/time/origin.ts:156 (origin)         |     – |     0 | medium   |
| D28 | Trimming clock history changes the stagger origin of a subject that is first probed late                                | src/engine/time/origin.ts:47 (leave)           |     – |     0 | medium   |
| D29 | A keep-state seek steps a voice that was already frozen at its cue                                                      | src/engine/time/origin.ts:95 (keptEnd)         |     – |     0 | medium   |
| D30 | A projection ignores the cached start of a nested owner's fade, so it dates the fade differently from a live probe      | src/engine/time/origin.ts:367 (startedAt)      |     – |     0 | medium   |
| D31 | Frozen state steps past its end after a child clock change on a rewound branch                                          | src/engine/time/origin.ts:220 (endOrigin)      |     – |     0 | medium   |
| D32 | A child cued while its owner is paused counts stateful time from before its cue                                         | src/engine/time/origin.ts:208 (origin)         |     – |     0 | medium   |
| D33 | A read of a past time older than the oldest kept clock extends the newest owned clock back to that time                 | src/engine/time/origin.ts:303 (clockAt)        |     – |     0 | medium   |
| D34 | A frozen stateful patch loses the time its clock paused at the end                                                      | src/engine/time/origin.ts:113 (keptLocalEnd)   |     – |     0 | medium   |
| D35 | A keep-state owner seek skips the final state step of a child running backward                                          | src/engine/time/origin.ts:98 (keptEnd)         |     – |     0 | medium   |
| D36 | Under two reversed clocks, a stateful stagger's catch-up starts too early                                               | src/engine/time/origin.ts:208 (origin)         |     – |     0 | medium   |
| D37 | An anchored fade can start too early across an owner rate change                                                        | src/engine/time/origin.ts:39 (ownerAnchor)     |     – |     0 | medium   |
| D38 | A reversed owner maps an unreachable child time to negative infinity                                                    | src/engine/time/owner.ts:65 (mixTime)          |     – |     0 | medium   |
| D39 | A long-lived owner keeps every increasing child completion time                                                         | src/engine/time/owner.ts:45 (Holding.left)     |     – |     0 | medium   |
| D40 | Nested clocks can map an unreachable start to a finite mark.                                                            | src/engine/time/owner.ts:66 (mixTime)          |     – |     0 | medium   |
| D41 | An owner cued partway through maps a child's start mark to a time before the owner exists.                              | src/engine/time/owner.ts:65 (mixTime)          |     – |     0 | medium   |
| D42 | A scheduled child exit is dated at the wrong edge of a remap plateau on reversal                                        | src/engine/time/owner.ts:74 (mixTime)          |     – |     0 | medium   |
| D43 | Heading reports motion while an owner remap holds the child clock still                                                 | src/engine/time/owner.ts:231 (heading)         |     – |     0 | medium   |
| D44 | A leaf remap masks the real direction of a voice that turns, so heading reports the wrong direction                     | src/engine/time/owner.ts:236 (heading)         |     – |     0 | medium   |
| D45 | An owner ramp can hide a child mark that is reachable at the edge of a remap plateau                                    | src/engine/time/owner.ts:77 (mixTime)          |     – |     0 | medium   |
| D46 | A child fades late when its owner reverses into a remap plateau                                                         | src/engine/time/owner.ts:77 (mixTime)          |     – |     0 | medium   |
| D47 | A pending child cannot start on a stationary remap plateau during reverse playback                                      | src/engine/time/owner.ts:233 (heading)         |     – |     0 | medium   |
| D48 | Under two nested owners, a mark uses the wrong edge of a remap plateau when the outer owner reverses                    | src/engine/time/owner.ts:84 (mixTime)          |     – |     0 | medium   |
| D49 | When an owner with no remap turns around, mixTime can date a reverse crossing that is still ahead to a time in the past | src/engine/time/owner.ts:86 (mixTime)          |     – |     0 | medium   |
| D50 | Pending children can be counted as unreachable on a remap plateau where they can start.                                 | src/engine/time/owner.ts:112 (plays)           |     – |     0 | low      |
| D51 | A reversing owner can retire a pending child before turning toward its start                                            | src/engine/time/owner.ts:163 (leftUnstarted)   |     – |     0 | medium   |
| D52 | A backward remap plateau can drop an owner before its quiet child plays again                                           | src/engine/time/owner.ts:154 (behind)          |     – |     0 | medium   |
| D53 | A named layered cue's bookkeeping voice can settle the show's played promise early                                      | src/engine/time/owner.ts:195 (childPlayed)     |     – |     0 | medium   |
| D54 | An owner drops a quiet child that is running forward toward its start                                                   | src/engine/time/owner.ts:158 (behind)          |     – |     0 | medium   |
| D55 | An owner can drop a waiting child when a sibling leaves on a remap plateau                                              | src/engine/time/owner.ts:131 (plays)           |     – |     0 | low      |
| D56 | A backward owner can date a waiting child's retirement before the child was cued                                        | src/engine/time/owner.ts:187 (leftUnstarted)   |     – |     0 | low      |
| D57 | Historical owner copies count children cued after the requested frame                                                   | src/engine/time/owner.ts:276 (rewire)          |     – |     0 | medium   |
| D58 | A historical read sees a child cut from its owner after the frame was read                                              | src/engine/time/owner.ts:279 (rewire)          |     – |     0 | medium   |
| D59 | A backward owner can discard a pending child while its remap holds the child's clock still                              | src/engine/time/owner.ts:182 (leftUnstarted)   |     – |     0 | medium   |
| D60 | An unresolved start anchor counts as unreachable as soon as its owner runs backward                                     | src/engine/time/owner.ts:136 (plays)           |     – |     0 | medium   |
| D61 | An owner drops its quiet children before a scheduled reversal can bring them back                                       | src/engine/time/owner.ts:153 (behind)          |     – |     0 | medium   |
| D62 | A pending child under an offset remap leaves at a frame-dependent time                                                  | src/engine/time/owner.ts:175 (leftUnstarted)   |     – |     0 | low      |
| D63 | An owner cued at a backward crossing ages its fade before it starts                                                     | src/engine/time/started.ts:50 (startedAt)      |     – |     0 | medium   |
| D64 | An owner stays live when its last quiet child's ramp turns short of returning                                           | src/engine/time/owner.ts:163 (behind)          |     – |     0 | medium   |
| D65 | An endless child is retired when its owner's scheduled turn would bring it back                                         | src/engine/time/owner.ts:176 (behind)          |     1 |     3 | medium   |
| D66 | A late nested owner's fade restarts at a moving clock's exact recrossing                                                | src/engine/time/started.ts:58 (startedAt)      |     1 |     2 | medium   |
| D67 | A live owner retains expired coast history until another child leaves                                                   | src/engine/time/owner.ts:62 (Holding.trim)     |     2 |     1 | low      |
| D68 | A seek in the cue frame can start a pending owner's fade partly complete                                                | src/engine/time/started.ts:51 (startedAt)      |     3 |     1 | medium   |
