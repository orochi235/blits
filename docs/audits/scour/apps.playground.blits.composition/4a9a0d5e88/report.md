# apps.playground.blits.composition: saturation

Repeated blind reviews of the area `apps.playground.blits.composition` (5 files, 740 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: D1 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.17. `skulkr scour report apps.playground.blits.composition` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       15 |  15 |       15 |  15 |   0 |          – |      – |        – | $0.27 |    $0.02 |     2.2 |
|   2 | codex  |        7 |   0 |       15 |   7 |   8 |       16.5 |    1.5 |     9.3% | $0.22 |    $0.03 |     1.6 |
|   3 | codex  |       11 |   1 |       16 |   6 |   2 |       22.0 |    6.0 |    13.2% | $0.25 |    $0.05 |     2.3 |
|   4 | codex  |       12 |   1 |       17 |   6 |   1 |       22.6 |    5.6 |    11.7% | $0.25 |    $0.06 |     1.9 |
|   5 | codex  |       11 |   2 |       19 |   7 |   2 |       28.8 |    9.8 |    10.7% | $0.19 |    $0.06 |     1.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       19 |       28.8 |    9.8 |    10.7% |       – |
| all sources | Chao2     |         5 |       19 |        5.0 |    9.8 |    10.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                             | where                                                     | first | codex | severity |
|-----|------------------------------------------------------------------------------------|-----------------------------------------------------------|------:|------:|----------|
| D1  | The reserved role `__proto__` cannot be made into a blend                          | apps/playground/src/blits/blend.ts:81 (setBlend)          |     1 |     5 | low      |
| D2  | Undeclared roles can be mistaken for blends                                        | apps/playground/src/blits/blend.ts:36 (blendOf)           |     1 |     5 | medium   |
| D3  | An unknown rule channel can throw in the composition validator                     | apps/playground/src/blits/load.ts:236 (rules)             |     1 |     5 | low      |
| D4  | An empty group ID lets an ownership cycle pass validation                          | apps/playground/src/blits/load.ts:189 (groupsOk)          |     1 |     5 | low      |
| D5  | Named easing curves selected in the editor make exports and share links unreadable | apps/playground/src/blits/load.ts:39 (easing)             |     1 |     5 | medium   |
| D6  | Serializable linear curves and two step variants fail to round-trip                | apps/playground/src/blits/load.ts:39 (easing)             |     1 |     4 | medium   |
| D7  | Dragging an announced mark to a grouped item creates a wait that cannot resolve    | apps/playground/src/blits/wire.ts:76 (placed)             |     1 |     5 | medium   |
| D8  | Timing drags can create anchor cycles that make a voice fail to cue                | apps/playground/src/blits/wire.ts:109 (wired)             |     1 |     4 | medium   |
| D9  | Wiring one blend member to another installs a self-reference                       | apps/playground/src/blits/wire.ts:78 (placed)             |     1 |     5 | medium   |
| D10 | Equivalent blend settings depend on JSON property order                            | apps/playground/src/blits/blend.ts:46 (strayOf)           |     1 |     3 | medium   |
| D11 | Titles written entirely in non-Latin characters lose their exported filenames      | apps/playground/src/blits/file.ts:8 (fileName)            |     1 |     1 | low      |
| D12 | A function patch with no declared writes passes the loader's negative test case    | apps/playground/src/blits/load.ts:69 (patch)              |     1 |     2 | low      |
| D13 | Fractional repeat counts load but make voices disappear                            | apps/playground/src/blits/load.ts:138 (voice)             |     1 |     1 | low      |
| D14 | Compositions accept easing functions that silently vanish on export                | apps/playground/src/blits/composition.ts:66 (Voice)       |     1 |     2 | low      |
| D15 | Spring and glide patches accept an easing field that playback discards             | apps/playground/src/blits/composition.ts:45 (PatchSource) |     1 |     1 | low      |
| D16 | Duplicate padded level names pass validation and share one signal                  | apps/playground/src/blits/load.ts:253 (load)              |     3 |     1 | low      |
| D17 | Loading a read-only legacy composition throws during migration                     | apps/playground/src/blits/load.ts:270 (load)              |     4 |     1 | low      |
| D18 | A timing wire can bind to a different voice with the same name.                    | apps/playground/src/blits/wire.ts:77 (placed)             |     5 |     1 | medium   |
| D19 | An imported inner mark can make its entire voice fail to cue.                      | apps/playground/src/blits/load.ts:125 (marked)            |     5 |     1 | low      |
| D20 | Group parameters omit authored marks                                               | apps/playground/src/blits/params.ts:113 (groupParams)     |     – |     0 | low      |
| D21 | A span's fit summary hides an explicit overrun cap                                 | apps/playground/src/blits/params.ts:96 (spanParams)       |     – |     0 | low      |
| D22 | A blend strip displays a member's discarded numeric weight.                        | apps/playground/src/blits/params.ts:101 (voiceParams)     |     – |     0 | medium   |
| D23 | Flow and desk parameters omit a function patch's step callback.                    | apps/playground/src/blits/params.ts:33 (patchParams)      |     – |     0 | low      |
| D24 | The placement editor refuses valid anchors nested five levels deep                 | apps/playground/src/blits/anchor.ts:52 (anchorFault)      |     – |     0 | low      |
| D25 | The beat preset waits forever inside an owner                                      | apps/playground/src/blits/anchor.ts:124 (PLACEMENTS)      |     – |     0 | medium   |
| D26 | The anchor writer can generate a name that its parser rejects.                     | apps/playground/src/blits/anchor.ts:36 (queryFault)       |     – |     0 | low      |
