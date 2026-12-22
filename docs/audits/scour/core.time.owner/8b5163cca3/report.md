# core.time.owner: saturation

Repeated blind reviews of the area `core.time.owner` (4 files, 743 lines) at the frozen commit
`8b5163cca3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.09. `skulkr scour report core.time.owner` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.21 |    $0.03 |     1.7 |
|   2 | codex  |        5 |   0 |        7 |   2 |   5 |        7.2 |    0.2 |     2.8% | $0.23 |    $0.06 |     1.8 |
|   3 | codex  |        5 |   0 |        7 |   1 |   2 |        7.2 |    0.2 |     2.0% | $0.20 |    $0.09 |     1.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        16 |       15 |       17.3 |    2.3 |    14.7% |       – |
| all sources | Chao2     |        16 |       15 |        3.0 |    2.3 |    14.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                  | where                                         | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------|------:|------:|----------|
| D1  | A reversed owner maps an unreachable child time to negative infinity                                                    | src/engine/time/owner.ts:65 (mixTime)         |     – |     0 | medium   |
| D2  | A long-lived owner keeps every increasing child completion time                                                         | src/engine/time/owner.ts:45 (Holding.left)    |     – |     0 | medium   |
| D3  | Nested clocks can map an unreachable start to a finite mark.                                                            | src/engine/time/owner.ts:66 (mixTime)         |     – |     0 | medium   |
| D4  | An owner cued partway through maps a child's start mark to a time before the owner exists.                              | src/engine/time/owner.ts:65 (mixTime)         |     – |     0 | medium   |
| D5  | A scheduled child exit is dated at the wrong edge of a remap plateau on reversal                                        | src/engine/time/owner.ts:74 (mixTime)         |     – |     0 | medium   |
| D6  | Heading reports motion while an owner remap holds the child clock still                                                 | src/engine/time/owner.ts:231 (heading)        |     – |     0 | medium   |
| D7  | Rewinding an owned child past a ramp's turn also undoes the earlier ramp command                                        | src/engine/time/span-clock.ts:19 (unfit)      |     – |     0 | medium   |
| D8  | A new rate written at a restored anchor leaves a superseded later rate queued                                           | src/engine/time/span-clock.ts:25 (unfit)      |     – |     0 | medium   |
| D9  | A leaf remap masks the real direction of a voice that turns, so heading reports the wrong direction                     | src/engine/time/owner.ts:236 (heading)        |     – |     0 | medium   |
| D10 | A backdated child fade refits its span against the wrong clock                                                          | src/engine/time/span-clock.ts:91 (readingAt)  |     – |     0 | medium   |
| D11 | An owner ramp can hide a child mark that is reachable at the edge of a remap plateau                                    | src/engine/time/owner.ts:77 (mixTime)         |     – |     0 | medium   |
| D12 | A child fades late when its owner reverses into a remap plateau                                                         | src/engine/time/owner.ts:77 (mixTime)         |     – |     0 | medium   |
| D13 | A pending child cannot start on a stationary remap plateau during reverse playback                                      | src/engine/time/owner.ts:233 (heading)        |     – |     0 | medium   |
| D14 | Under two nested owners, a mark uses the wrong edge of a remap plateau when the outer owner reverses                    | src/engine/time/owner.ts:84 (mixTime)         |     – |     0 | medium   |
| D15 | Restoring an owner's rate leaves descendant fades fitted to the displaced clock                                         | src/engine/time/span-clock.ts:16 (unfit)      |     – |     0 | medium   |
| D16 | When an owner with no remap turns around, mixTime can date a reverse crossing that is still ahead to a time in the past | src/engine/time/owner.ts:86 (mixTime)         |     – |     0 | medium   |
| D17 | A held member grid can make a recorded transport grid throw during replay.                                              | src/engine/time/grid-set.ts:54 (setGrid)      |     1 |     3 | medium   |
| D18 | Committing a held grid can discard its cell origin.                                                                     | src/engine/time/grid-set.ts:72 (setGrid)      |     1 |     2 | medium   |
| D19 | Next-frame scheduling misses grid changes before the next cell.                                                         | src/engine/time/grid.ts:172 (nextBoundary)    |     1 |     2 | medium   |
| D20 | The next-frame query looks toward larger mix times during reverse playback.                                             | src/engine/time/grid-set.ts:106 (nextFrameAt) |     1 |     3 | medium   |
| D21 | A grid transition makes a trace hold values across ungridded time.                                                      | src/engine/time/grid.ts:193 (boundariesIn)    |     1 |     3 | medium   |
| D22 | A historical span refit can read a child clock written after the refit time.                                            | src/engine/time/span-clock.ts:59 (readingAt)  |     1 |     3 | medium   |
| D23 | Pending children can be counted as unreachable on a remap plateau where they can start.                                 | src/engine/time/owner.ts:112 (plays)          |     1 |     1 | low      |
