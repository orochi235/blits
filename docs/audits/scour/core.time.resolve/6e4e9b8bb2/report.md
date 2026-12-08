# core.time.resolve: saturation

Repeated blind reviews of the area `core.time.resolve` (4 files, 787 lines) at the frozen commit
`6e4e9b8bb2`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.14. `skulkr scour report core.time.resolve` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       17 |  17 |       17 |  17 |   0 |          – |      – |        – | $0.43 |    $0.03 |     3.6 |
|   2 | codex  |       13 |   5 |       22 |  14 |   8 |       28.1 |    6.1 |    21.8% | $0.40 |    $0.04 |     3.1 |
|   3 | codex  |       10 |   2 |       24 |  15 |   2 |       61.5 |   37.5 |    33.1% | $0.32 |    $0.05 |     2.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |         6 |       35 |        3.0 |   15.1 |    18.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                       | where                                         | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------|-----------------------------------------------|------:|------:|----------|
| D1  | A voice cannot anchor to an existing announced mark with the same name                       | src/engine/time/place.ts:137 (checkPlacement) |     1 |     3 | medium   |
| D2  | A gone voice's old anchors can make a new cue fail cycle validation                          | src/engine/time/place.ts:147 (checkPlacement) |     – |     0 | medium   |
| D3  | A forgotten voice in another mix can suppress a self-wait error                              | src/engine/time/place.ts:102 (checkPlacement) |     1 |     3 | medium   |
| D4  | A next anchor skips the mark it was waiting for when a frame crosses it                      | src/engine/time/place.ts:421 (timeOf)         |     1 |     1 | medium   |
| D5  | A follower can miss its start frame when a later mix repins its target                       | src/engine/time/place.ts:191 (place)          |     1 |     3 | medium   |
| D6  | A pending anchor retains every dropped mix it has queried on a score                         | src/engine/time/place.ts:524 (foldOf)         |     1 |     3 | medium   |
| D7  | Fading an unresolved voice before the first sync can leave it fading forever                 | src/engine/time/now.ts:7 (nowFor)             |     1 |     3 | medium   |
| D8  | A same-name query is rejected even when its tag excludes the asking voice                    | src/engine/time/place.ts:137 (checkPlacement) |     1 |     3 | medium   |
| D9  | Two anchors can answer different times for the same retained gone voice                      | src/engine/time/place.ts:493 (timeOf)         |     – |     0 | medium   |
| D10 | A pending voice starts at a superseded match's time when its current match is unresolved.    | src/engine/time/place.ts:199 (place)          |     2 |     1 | high     |
| D11 | Followers of a span child miss the sync that first places the child.                         | src/engine/time/place.ts:243 (place)          |     – |     0 | medium   |
| D12 | Cycle checking follows dependencies of placements that are already fixed.                    | src/engine/time/place.ts:149 (checkPlacement) |     1 |     2 | medium   |
| D13 | A coast placement can wait on an out placement that depends on the same coast.               | src/engine/time/place.ts:144 (checkPlacement) |     – |     0 | medium   |
| D14 | An anchored fade still fires after its target loses the mark.                                | src/engine/time/place.ts:214 (place)          |     – |     0 | medium   |
| D15 | A paused transport ramp leaves a stale start time on a host-timestamp anchor.                | src/engine/time/place.ts:208 (place)          |     1 |     1 | medium   |
| D16 | A join reuses a mark that its still-live target can no longer reach.                         | src/engine/time/place.ts:317 (member)         |     2 |     1 | medium   |
| D17 | A rate change can make a cross-mix follower start before its pinned source.                  | src/engine/time/place.ts:198 (place)          |     – |     0 | medium   |
| D18 | A scored anchor reads a stale fade-in mark after reduced motion changes.                     | src/engine/time/place.ts:493 (timeOf)         |     – |     0 | low      |
| D19 | A reversed owner maps an unreachable child time to negative infinity                         | src/engine/time/owner.ts:65 (mixTime)         |     – |     0 | medium   |
| D20 | A long-lived owner keeps every increasing child completion time                              | src/engine/time/owner.ts:45 (Holding.left)    |     2 |     1 | medium   |
| D21 | Nested clocks can map an unreachable start to a finite mark.                                 | src/engine/time/owner.ts:66 (mixTime)         |     – |     0 | medium   |
| D22 | Cycle validation rejects an any join because of a branch that cannot win.                    | src/engine/time/place.ts:107 (checkPlacement) |     1 |     2 | medium   |
| D23 | An owned voice can advertise a start before its owner exists.                                | src/engine/time/place.ts:84 (startOf)         |     1 |     1 | medium   |
| D24 | A join can reuse a target from a discarded history branch.                                   | src/engine/time/resolve.ts:106 (member)       |     1 |     3 | medium   |
| D25 | Time-based resolvers lose eligible marks when voices are forgotten.                          | src/engine/time/resolve.ts:233 (timeOf)       |     1 |     1 | medium   |
| D26 | An unresolved member can prevent an all join from seeing a later known member.               | src/engine/time/resolve.ts:38 (resolve)       |     1 |     1 | medium   |
| D27 | A child can wait forever on its owner's end.                                                 | src/engine/time/place.ts:134 (checkPlacement) |     1 |     1 | medium   |
| D28 | Resolving one query can hide a mix's departed marks from other queries.                      | src/engine/time/resolve.ts:245 (timeOf)       |     1 |     1 | medium   |
| D29 | Validation treats an unresolved candidate of a time-based query as a required dependency.    | src/engine/time/place.ts:127 (checkPlacement) |     1 |     1 | medium   |
| D30 | An unknown member of a nested all join delays an any join past its earliest possible answer. | src/engine/time/resolve.ts:88 (leadOf)        |     2 |     1 | medium   |
| D31 | An any join treats an upcoming announcement on a paused mix as a settled answer.             | src/engine/time/resolve.ts:51 (resolve)       |     2 |     1 | medium   |
| D32 | An owner cued partway through maps a child's start mark to a time before the owner exists.   | src/engine/time/owner.ts:65 (mixTime)         |     3 |     1 | medium   |
| D33 | A join reuses a stale answer when a new matching voice has no mark yet.                      | src/engine/time/resolve.ts:106 (member)       |     3 |     1 | medium   |
| D34 | An unresolved replacement can make an all join start at the previous target's time           | src/engine/time/place.ts:317 (member)         |     – |     0 | medium   |
| D35 | Cycle validation rejects an any join that can resolve on its own                             | src/engine/time/place.ts:119 (checkPlacement) |     – |     0 | medium   |
| D36 | Cycle checking rejects a resolver that can use an independent known match.                   | src/engine/time/place.ts:139 (checkPlacement) |     – |     0 | medium   |
| D37 | Cycle checking can reject a next query because of a candidate with no mark.                  | src/engine/time/place.ts:140 (checkPlacement) |     – |     0 | medium   |
