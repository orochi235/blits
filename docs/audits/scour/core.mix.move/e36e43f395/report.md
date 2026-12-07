# core.mix.move: saturation

Repeated blind reviews of the area `core.mix.move` (3 files, 961 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.19. `skulkr scour report core.mix.move` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   8 |        8 |   8 |   0 |          – |      – |        – | $0.40 |    $0.05 |     2.7 |
|   2 | codex  |        6 |   3 |       11 |   8 |   3 |       16.3 |    5.3 |    32.7% | $0.34 |    $0.07 |     2.4 |
|   3 | codex  |        9 |   5 |       16 |   9 |   7 |       19.9 |    3.9 |    22.0% | $0.34 |    $0.07 |     2.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       16 |       19.9 |    3.9 |    22.0% |       – |
| all sources | Chao2     |         3 |       16 |        3.0 |    3.9 |    22.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                   | where                                                                         | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------|------:|------:|----------|
| D1  | An owner seek starts a pending child at the exact edge while running backward                            | src/engine/mix/hosts.ts:260 (handleHost)                                      |     1 |     2 | medium   |
| D2  | Moving a subject into a spare plot slot can leave it out of the spatial grid                             | src/engine/mix/plot.ts:86 (put)                                               |     1 |     1 | medium   |
| D3  | Lanes miss history enabled through a shared transport                                                    | src/engine/mix/hosts.ts:119 (laneHost)                                        |     1 |     1 | medium   |
| D4  | A later scheduled fade can replace the natural end of a voice frozen only before its start               | src/engine/mix/move.ts:228 (visitOne)                                         |     1 |     2 | medium   |
| D5  | A numeric fade scheduled before a pending voice's start misses its requested time                        | src/engine/mix/move.ts:223 (visitOne)                                         |     1 |     2 | medium   |
| D6  | A rate reversal can hide a one-shot's earlier natural end                                                | src/engine/mix/move.ts:239 (visitOne)                                         |     1 |     2 | medium   |
| D7  | A nested probe can give a sharing patch's newly kept state to the wrong subject                          | src/engine/mix/hosts.ts:206 (stateful)                                        |     1 |     1 | medium   |
| D8  | A handle seek can report an exact rebuild under an input-weighted owner                                  | src/engine/mix/hosts.ts:191 (seekDoubt)                                       |     1 |     1 | medium   |
| D9  | A subject placed after plot inherits coordinates from the unused tail of the array                       | src/engine/mix/plot.ts:47 (place)                                             |     2 |     2 | medium   |
| D10 | A sync drops late announcements before bookers can take them                                             | src/engine/mix/move.ts:66 (moveTo)                                            |     2 |     2 | medium   |
| D11 | An owner's weightOf reads a new subject and returns the current weight instead of the last probed weight | src/engine/mix/hosts.ts:272 (handleHost.weightOf)                             |     2 |     2 | medium   |
| D12 | A late sync starts an anchored fade after the voice has already ended.                                   | src/engine/mix/move.ts:225 (visitOne)                                         |     3 |     1 | medium   |
| D13 | A history drop leaves a plotted subject in place after its retention window closes.                      | src/engine/mix/move.ts:546 (forget)                                           |     3 |     1 | medium   |
| D14 | Retiring a voice skips the unbooked hits from its last pass.                                             | src/engine/mix/move.ts:88 (moveTo)                                            |     3 |     1 | medium   |
| D15 | Replotting the same live objects accumulates finalizer registrations.                                    | src/engine/mix/plot.ts:42 (plot)                                              |     3 |     1 | medium   |
| D16 | Replotting can apply a finder's old membership to the wrong subject.                                     | src/engine/mix/plot.ts:43 (plot)                                              |     3 |     1 | medium   |
| D17 | Touch cannot invalidate only the undefined subject                                                       | src/engine/mix/touch.ts:12 (touch), src/engine/mix/mixer.ts:814 (Mixer.touch) |     – |     0 | low      |
| D18 | Touch misses cached deltas when a voice has just stopped sharing records                                 | src/engine/mix/touch.ts:20 (touch)                                            |     – |     0 | medium   |
| D19 | Touch leaves the old tape branch active after a seek back                                                | src/engine/mix/touch.ts:28 (touch)                                            |     – |     0 | medium   |
| D20 | Touch can refresh a declared host field without preserving the new reading                               | src/engine/mix/touch.ts:11 (touch)                                            |     – |     0 | medium   |
