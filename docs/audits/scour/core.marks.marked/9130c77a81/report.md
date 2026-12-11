# core.marks.marked: saturation

Repeated blind reviews of the area `core.marks.marked` (2 files, 502 lines) at the frozen commit
`9130c77a81`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (15.0%). The next defect should cost about $0.68. `skulkr scour report core.marks.marked` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.52 |    $0.13 |     2.5 |
|   2 | codex  |        3 |   0 |        4 |   1 |   3 |        4.1 |    0.1 |     2.0% | $0.44 |    $0.24 |     2.4 |
|   3 | codex  |        3 |   0 |        4 |   1 |   0 |        4.0 |    0.0 |     0.0% | $0.38 |    $0.34 |     1.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        10 |        8 |       10.7 |    2.7 |    15.0% |       – |
| all sources | Chao2     |        10 |        8 |        3.0 |    2.7 |    15.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                  | where                                              | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------|----------------------------------------------------|------:|------:|----------|
| D1  | Adding a child leaves its owner's indexed end and coast stale                                           | src/engine/marks/marked.ts:51 (MarkIndex.touch)    |     – |     0 | medium   |
| D2  | Changing an owner's rate leaves its children's indexed marks stale                                      | src/engine/marks/marked.ts:51 (MarkIndex.touch)    |     – |     0 | medium   |
| D3  | An unbounded mark query lists unreachable marks at Infinity                                             | src/engine/marks/marked.ts:240 (walk)              |     – |     0 | low      |
| D4  | One cross-mix query can hide departed voices from later queries on their score                          | src/engine/marks/scored.ts:53 (unhold)             |     – |     0 | medium   |
| D5  | Score version entries survive the removal of all voices and departed marks on the score                 | src/engine/marks/scored.ts:84 (scoreTouched)       |     – |     0 | low      |
| D6  | Resetting the mark index keeps a whole obsolete snapshot alive until the next query                     | src/engine/marks/marked.ts:72 (MarkIndex.reset)    |     – |     0 | medium   |
| D7  | A mix restored after a drop loses cross-mix lookup of its departed marks                                | src/engine/marks/scored.ts:64 (scoredJoin)         |     – |     0 | medium   |
| D8  | Score membership accumulates after short-lived scored children are forgotten                            | src/engine/marks/scored.ts:35 (hold)               |     – |     0 | medium   |
| D9  | Moving a plain owner's pending start leaves its children's indexed marks stale                          | src/engine/marks/marked.ts:59 (MarkIndex.touch)    |     – |     0 | medium   |
| D10 | Retiming an owner leaves indexed marks stale for its retired children                                   | src/engine/marks/marked.ts:50 (MarkIndex.touch)    |     – |     0 | medium   |
| D11 | A rewind keeps obsolete score index voice lists alive after the timeline branches                       | src/engine/marks/scored.ts:74 (scoredJoin)         |     – |     0 | low      |
| D12 | When an outer fit retimes a nested span, the mark index does not refresh the span's descendants         | src/engine/marks/marked.ts:52 (MarkIndex.touch)    |     – |     0 | medium   |
| D13 | Changing one layer of a named show cue does not refresh the cue's indexed in mark, so it stays stale    | src/engine/marks/marked.ts:52 (MarkIndex.touch)    |     1 |     3 | medium   |
| D14 | Arc part marks can stay indexed at the old blend boundary after reduced motion takes effect             | src/engine/marks/marked.ts:140 (MarkIndex.flush)   |     1 |     3 | medium   |
| D15 | A reduce callback that throws during rebuild leaves the mark index incomplete when the query is retried | src/engine/marks/marked.ts:179 (MarkIndex.rebuild) |     1 |     3 | medium   |
| D16 | A score anchor can start at the end a sleeping voice's fade had before it woke                          | src/engine/marks/scored.ts:118 (scoreVersion)      |     1 |     1 | medium   |
