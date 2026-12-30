# core.time.resolve: saturation

Repeated blind reviews of the area `core.time.resolve` (5 files, 787 lines) at the frozen commit
`6e4e9b8bb2`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D74 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.32. `skulkr ledger report core.time.resolve` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       17 |   8 |       17 |  17 |   0 |          – |      – |        – | $0.43 |    $0.03 |     3.6 |
|   2 | codex  |       13 |   2 |       22 |  14 |   8 |       28.1 |    6.1 |    21.8% | $0.40 |    $0.04 |     3.1 |
|   3 | codex  |       10 |   2 |       24 |  15 |   2 |       61.5 |   37.5 |    33.1% | $0.32 |    $0.05 |     2.6 |
|   4 | codex  |        7 |   4 |       28 |  19 |   2 |       95.7 |   67.7 |    40.4% | $0.59 |    $0.06 |     3.7 |
|   5 | codex  |        7 |   2 |       30 |  18 |   5 |       55.9 |   25.9 |    32.3% | $0.52 |    $0.08 |     2.8 |
|   6 | codex  |        8 |   4 |       34 |  20 |   6 |       61.8 |   27.8 |    31.9% | $0.54 |    $0.08 |     3.3 |
|   7 | codex  |        9 |   9 |       43 |  29 |   6 |      103.1 |   60.1 |    41.7% | $0.46 |    $0.08 |     3.1 |
|   8 | codex  |       10 |   4 |       47 |  27 |  12 |       73.6 |   26.6 |    31.9% | $0.42 |    $0.08 |     3.3 |
|   9 | codex  |        8 |   2 |       49 |  28 |   8 |       92.6 |   43.6 |    31.5% | $0.51 |    $0.09 |     3.2 |
|  10 | codex  |        9 |   2 |       51 |  29 |   7 |      105.1 |   54.1 |    29.9% | $0.46 |    $0.09 |     3.1 |
|  11 | codex  |        9 |   3 |       54 |  32 |   7 |      120.5 |   66.5 |    30.4% | $0.38 |    $0.09 |     2.6 |
|  12 | codex  |        3 |   3 |       57 |  35 |   7 |      137.2 |   80.2 |    32.5% | $0.49 |    $0.10 |     3.2 |
|  13 | codex  |        3 |   1 |       58 |  34 |   9 |      117.3 |   59.3 |    30.4% | $0.43 |    $0.10 |     2.8 |
|  14 | codex  |        8 |   7 |       65 |  41 |   8 |      162.6 |   97.6 |    34.6% | $0.57 |    $0.10 |     3.5 |
|  15 | codex  |        6 |   1 |       66 |  38 |  12 |      122.2 |   56.2 |    30.0% | $0.46 |    $0.11 |     2.8 |
|  16 | codex  |        6 |   3 |       69 |  41 |   9 |      156.6 |   87.6 |    31.4% | $0.58 |    $0.11 |     4.2 |
|  17 | codex  |        3 |   1 |       70 |  42 |   8 |      173.8 |  103.8 |    31.6% | $0.48 |    $0.12 |     2.9 |
|  18 | codex  |        4 |   1 |       71 |  42 |   8 |      175.1 |  104.1 |    30.7% | $0.41 |    $0.12 |     2.6 |
|  19 | codex  |        5 |   2 |       73 |  43 |   9 |      170.3 |   97.3 |    30.2% | $0.48 |    $0.12 |     3.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         8 |       19 |       45.5 |   26.5 |    27.5% |       – |
| all sources | Chao2     |        22 |       84 |       19.0 |   64.4 |    24.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                | where                                         | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------|-----------------------------------------------|------:|------:|----------|
| D1  | A voice cannot anchor to an existing announced mark with the same name                                | src/engine/time/place.ts:137 (checkPlacement) |     1 |     3 | medium   |
| D2  | A gone voice's old anchors can make a new cue fail cycle validation                                   | src/engine/time/place.ts:147 (checkPlacement) |     – |     0 | medium   |
| D3  | A forgotten voice in another mix can suppress a self-wait error                                       | src/engine/time/place.ts:102 (checkPlacement) |     1 |     3 | medium   |
| D4  | A next anchor skips the mark it was waiting for when a frame crosses it                               | src/engine/time/place.ts:421 (timeOf)         |     1 |     1 | medium   |
| D5  | A follower can miss its start frame when a later mix repins its target                                | src/engine/time/place.ts:191 (place)          |     1 |     3 | medium   |
| D6  | A pending anchor retains every dropped mix it has queried on a score                                  | src/engine/time/place.ts:524 (foldOf)         |     1 |     3 | medium   |
| D7  | Fading an unresolved voice before the first sync can leave it fading forever                          | src/engine/time/now.ts:7 (nowFor)             |     1 |     3 | medium   |
| D8  | A same-name query is rejected even when its tag excludes the asking voice                             | src/engine/time/place.ts:137 (checkPlacement) |     1 |     3 | medium   |
| D9  | Two anchors can answer different times for the same retained gone voice                               | src/engine/time/place.ts:493 (timeOf)         |     – |     0 | medium   |
| D10 | A pending voice starts at a superseded match's time when its current match is unresolved.             | src/engine/time/place.ts:199 (place)          |     2 |     1 | high     |
| D11 | Followers of a span child miss the sync that first places the child.                                  | src/engine/time/place.ts:243 (place)          |     – |     0 | medium   |
| D12 | Cycle checking follows dependencies of placements that are already fixed.                             | src/engine/time/place.ts:149 (checkPlacement) |     1 |     2 | medium   |
| D13 | A coast placement can wait on an out placement that depends on the same coast.                        | src/engine/time/place.ts:144 (checkPlacement) |     – |     0 | medium   |
| D14 | An anchored fade still fires after its target loses the mark.                                         | src/engine/time/place.ts:214 (place)          |     – |     0 | medium   |
| D15 | A paused transport ramp leaves a stale start time on a host-timestamp anchor.                         | src/engine/time/place.ts:208 (place)          |     1 |     1 | medium   |
| D16 | A join reuses a mark that its still-live target can no longer reach.                                  | src/engine/time/place.ts:317 (member)         |     2 |     1 | medium   |
| D17 | A rate change can make a cross-mix follower start before its pinned source.                           | src/engine/time/place.ts:198 (place)          |     – |     0 | medium   |
| D18 | A scored anchor reads a stale fade-in mark after reduced motion changes.                              | src/engine/time/place.ts:493 (timeOf)         |     – |     0 | low      |
| D19 | A reversed owner maps an unreachable child time to negative infinity                                  | src/engine/time/owner.ts:65 (mixTime)         |     – |     0 | medium   |
| D20 | A long-lived owner keeps every increasing child completion time                                       | src/engine/time/owner.ts:45 (Holding.left)    |     2 |     1 | medium   |
| D21 | Nested clocks can map an unreachable start to a finite mark.                                          | src/engine/time/owner.ts:66 (mixTime)         |     – |     0 | medium   |
| D22 | Cycle validation rejects an any join because of a branch that cannot win.                             | src/engine/time/place.ts:107 (checkPlacement) |     1 |     2 | medium   |
| D23 | An owned voice can advertise a start before its owner exists.                                         | src/engine/time/place.ts:84 (startOf)         |     1 |     1 | medium   |
| D24 | A join can reuse a target from a discarded history branch.                                            | src/engine/time/resolve.ts:106 (member)       |     1 |     3 | medium   |
| D25 | Time-based resolvers lose eligible marks when voices are forgotten.                                   | src/engine/time/resolve.ts:233 (timeOf)       |     1 |     1 | medium   |
| D26 | An unresolved member can prevent an all join from seeing a later known member.                        | src/engine/time/resolve.ts:38 (resolve)       |     1 |     1 | medium   |
| D27 | A child can wait forever on its owner's end.                                                          | src/engine/time/place.ts:134 (checkPlacement) |     1 |     1 | medium   |
| D28 | Resolving one query can hide a mix's departed marks from other queries.                               | src/engine/time/resolve.ts:245 (timeOf)       |     1 |     1 | medium   |
| D29 | Validation treats an unresolved candidate of a time-based query as a required dependency.             | src/engine/time/place.ts:127 (checkPlacement) |     1 |     1 | medium   |
| D30 | An unknown member of a nested all join delays an any join past its earliest possible answer.          | src/engine/time/resolve.ts:88 (leadOf)        |     2 |     1 | medium   |
| D31 | An any join treats an upcoming announcement on a paused mix as a settled answer.                      | src/engine/time/resolve.ts:51 (resolve)       |     2 |     1 | medium   |
| D32 | An owner cued partway through maps a child's start mark to a time before the owner exists.            | src/engine/time/owner.ts:65 (mixTime)         |     3 |     1 | medium   |
| D33 | A join reuses a stale answer when a new matching voice has no mark yet.                               | src/engine/time/resolve.ts:106 (member)       |     3 |     1 | medium   |
| D34 | An unresolved replacement can make an all join start at the previous target's time                    | src/engine/time/place.ts:317 (member)         |     – |     0 | medium   |
| D35 | Cycle validation rejects an any join that can resolve on its own                                      | src/engine/time/place.ts:119 (checkPlacement) |     – |     0 | medium   |
| D36 | Cycle checking rejects a resolver that can use an independent known match.                            | src/engine/time/place.ts:139 (checkPlacement) |     – |     0 | medium   |
| D37 | Cycle checking can reject a next query because of a candidate with no mark.                           | src/engine/time/place.ts:140 (checkPlacement) |     – |     0 | medium   |
| D38 | An owned 'in' placement can wait forever when its fade overlaps the owner's opening                   | src/engine/time/place.ts:83 (settle)          |     4 |     3 | medium   |
| D39 | A known end can retire a voice still waiting on its anchor before its start is resolved               | src/engine/time/place.ts:112 (settle)         |     4 |     2 | medium   |
| D40 | A bare anchor picks up another mix's announced mark through an inherited score                        | src/engine/time/resolve.ts:288 (hears)        |     4 |     1 | medium   |
| D41 | An arc anchored at 'in' ignores a ramp applied before the arc starts                                  | src/engine/time/place.ts:85 (settle)          |     4 |     2 | medium   |
| D42 | A mark announced as now before the first sync cannot start its follower on that sync                  | src/engine/time/resolve.ts:268 (timeOf)       |     5 |     2 | medium   |
| D43 | A paused owner can start an anchored child ahead of its target mark                                   | src/engine/time/resolve.ts:91 (resolve)       |     5 |     2 | medium   |
| D44 | A backward-running owner drops the lead time for a child's full-in placement                          | src/engine/time/place.ts:86 (settle)          |     6 |     1 | medium   |
| D45 | A backward-running owner's any join rejects an earlier answer that is still possible                  | src/engine/time/resolve.ts:69 (resolve)       |     6 |     1 | medium   |
| D46 | Read-ahead joins forget member answers learned during replay                                          | src/engine/time/resolve.ts:132 (member)       |     6 |     1 | medium   |
| D47 | A known late member of an all join does not rule out that branch of an any join                       | src/engine/time/resolve.ts:112 (leadOf)       |     6 |     1 | medium   |
| D48 | The cycle check refuses a start that can be placed by an independent out                              | src/engine/time/check.ts:103 (sideWaits)      |     7 |     5 | medium   |
| D49 | A past announcement can mask a placement cycle under next                                             | src/engine/time/check.ts:161 (anchorWaits)    |     7 |     5 | medium   |
| D50 | A nested all can make an any join commit while a paused-clock candidate is still unresolved           | src/engine/time/resolve.ts:108 (answer)       |     7 |     1 | medium   |
| D51 | Next skips the mark that placed a pending voice when a positive offset delays its start               | src/engine/time/resolve.ts:306 (nextFrom)     |     7 |     3 | medium   |
| D52 | An anchored out or end fires early on a stationary owner                                              | src/engine/time/place.ts:202 (outNext)        |     7 |     5 | medium   |
| D53 | A sibling following a start on a held clock loses the start's mix floor                               | src/engine/time/resolve.ts:130 (answer)       |     7 |     2 | medium   |
| D54 | A joined start loses a known mark's mix floor when the announcing mix drops                           | src/engine/time/resolve.ts:155 (member)       |     7 |     5 | medium   |
| D55 | A score-qualified query cannot follow a sibling's pre-opening start                                   | src/engine/time/resolve.ts:124 (answer)       |     7 |     4 | medium   |
| D56 | Cueing a child can close an undetected cycle through its owner's start                                | src/engine/time/check.ts:100 (sideWaits)      |     7 |     4 | medium   |
| D57 | Cross-mix anchor chains settle only one mix per sync when the mixes joined in reverse order           | src/engine/time/place.ts:222 (settle)         |     8 |     1 | medium   |
| D58 | The placement type accepts two anchors for the same edge                                              | src/engine/time/anchor.ts:103 (readSpec)      |     8 |     1 | low      |
| D59 | A plain voice spec accepts both subject selectors at once                                             | src/engine/time/anchor.ts:98 (readSpec)       |     8 |     1 | low      |
| D60 | A voice spec accepts both a timestamp and an anchor for its start                                     | src/engine/time/anchor.ts:107 (readSpec)      |     8 |     1 | low      |
| D61 | Reusing and editing a query object can change an existing cue or leave its old result cached          | src/engine/time/anchor.ts:65 (readAnchor)     |     9 |     1 | medium   |
| D62 | A paused span can start a child before its earliest announcement                                      | src/engine/time/resolve.ts:51 (resolve)       |     9 |     1 | medium   |
| D63 | Mutually anchored span floors form a cycle the check misses, leaving both children pending            | src/engine/time/check.ts:99 (sideWaits)       |    10 |     1 | medium   |
| D64 | Giving an owner an out hides a placement cycle through its coast mark from the cycle check            | src/engine/time/check.ts:108 (sideWaits)      |    10 |     1 | medium   |
| D65 | An empty join is accepted silently and leaves its cue waiting forever                                 | src/engine/time/anchor.ts:49 (readAnchor)     |    11 |     1 | low      |
| D66 | Paging skips next anchors used to fit a span child                                                    | src/engine/time/resolve.ts:324 (nextPicks)    |    11 |     1 | medium   |
| D67 | The placement check misses a cycle through a fade-in mark                                             | src/engine/time/check.ts:117 (checkPlacement) |    11 |     1 | medium   |
| D68 | A layered show loses its private selectors when played on a mix from another copy of blits            | src/engine/time/cue-layer.ts:4 (cueLayer)     |     – |     0 | medium   |
| D69 | The placement type accepts two anchors for the same edge                                              | src/engine/time/anchor.ts:103 (readSpec)      |     – |     0 | low      |
| D70 | A plain voice spec accepts both subject selectors at once                                             | src/engine/time/anchor.ts:98 (readSpec)       |     – |     0 | low      |
| D71 | A voice spec accepts both a timestamp and an anchor for its start                                     | src/engine/time/anchor.ts:107 (readSpec)      |     – |     0 | low      |
| D72 | Reusing and editing a query object can change an existing cue or leave its old result cached          | src/engine/time/anchor.ts:65 (readAnchor)     |     – |     0 | medium   |
| D73 | An empty join is accepted silently and leaves its cue waiting forever                                 | src/engine/time/anchor.ts:49 (readAnchor)     |     – |     0 | low      |
| D74 | A pending next anchor can skip its selected voice as soon as that voice leaves                        | src/engine/time/resolve.ts:375 (pickMark)     |    12 |     5 | medium   |
| D75 | A numeric start anchor stays pending when its host timestamp arrives under a held drive               | src/engine/time/place.ts:177 (startNext)      |    12 |     3 | medium   |
| D76 | A nested voice's start mark can precede the floor that opens its owner                                | src/engine/time/place.ts:34 (startOf)         |    12 |     1 | medium   |
| D77 | A future numeric start can land immediately after a reverse drive is paused                           | src/engine/time/resolve.ts:72 (resolve)       |    13 |     1 | medium   |
| D78 | A sibling's fade-in mark loses its absolute date on a stopped owner                                   | src/engine/time/resolve.ts:285 (pickMark)     |    14 |     2 | medium   |
| D79 | The first next pick can skip an announcement crossed by one sync                                      | src/engine/time/resolve.ts:259 (pickMark)     |    14 |     4 | medium   |
| D80 | A future stop collapses a later external mark to the start of the stop                                | src/engine/time/resolve.ts:149 (resolve)      |    14 |     3 | medium   |
| D81 | An all join uses the first event when an owner's clock runs backward                                  | src/engine/time/resolve.ts:89 (resolve)       |    14 |     4 | medium   |
| D82 | A backdated external out mark moves across an owner's rate change                                     | src/engine/time/place.ts:223 (outNext)        |    14 |     1 | medium   |
| D83 | An unresolved alternative can block any after a known event passes on a reversing owner               | src/engine/time/resolve.ts:138 (resolve)      |    14 |     1 | medium   |
| D84 | Adding an anchor drops voice options supplied by stable prototype getters                             | src/engine/time/anchor.ts:143 (readSpec)      |    14 |     4 | medium   |
| D85 | Resuming a paused owner redates a child's anchored start                                              | src/engine/time/place.ts:34 (startOf)         |    15 |     1 | medium   |
| D86 | A reverse-running top-level mix can settle an any anchor before the earlier member is known           | src/engine/time/resolve.ts:138 (resolve)      |    16 |     1 | medium   |
| D87 | An anchored end can retire a child whose finite local start is out of reach while its owner is paused | src/engine/time/place.ts:222 (outNext)        |    16 |     1 | medium   |
| D88 | Paging can discard the next fade-out mark of a voice that is already playing                          | src/engine/time/resolve.ts:392 (nextPicks)    |    16 |     1 | medium   |
| D89 | A pending next anchor skips its selected announcement when a rate change moves it earlier             | src/engine/time/resolve.ts:259 (pickMark)     |    17 |     1 | medium   |
| D90 | An unknown member can lose an any join before its earlier mark arrives on a stopped owner             | src/engine/time/resolve.ts:98 (resolve)       |    18 |     2 | medium   |
| D91 | A pending next query can get stuck on an announcement before its owner opens                          | src/engine/time/resolve.ts:117 (resolve)      |    19 |     1 | medium   |
| D92 | A show's derived end can select a different next beat from its start                                  | src/engine/time/place.ts:124 (outTarget)      |    19 |     1 | medium   |
