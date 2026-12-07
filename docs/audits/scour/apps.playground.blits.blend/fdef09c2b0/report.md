# apps.playground.blits.blend: saturation

Repeated blind reviews of the area `apps.playground.blits.blend` (5 files, 528 lines) at the frozen commit
`fdef09c2b0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (19.1%). The next defect should cost about $0.16. `skulkr scour report apps.playground.blits.blend` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   8 |        8 |   8 |   0 |          – |      – |        – | $0.32 |    $0.04 |     2.4 |
|   2 | codex  |        9 |   3 |       11 |   5 |   6 |       12.0 |    1.0 |     8.7% | $0.30 |    $0.06 |     2.2 |
|   3 | codex  |        9 |   2 |       13 |   5 |   3 |       15.8 |    2.8 |    12.0% | $0.26 |    $0.07 |     1.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       19 |       34.0 |   15.0 |    19.1% |       – |
| all sources | Chao2     |         6 |       19 |        3.0 |   15.0 |    19.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                      | where                                                                                                | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A fit step's fault counter can overwrite a voice's counter                                  | apps/playground/src/blits/cueGroups.ts:169 (cueAll, keep)                                            |     2 |     2 | low      |
| D2  | Dragging an announced mark creates an anchor to the diagram ID suffix                       | apps/playground/src/blits/wire.ts:106 (wired)                                                        |     1 |     3 | medium   |
| D3  | Wiring a timing edge can create a placement cycle                                           | apps/playground/src/blits/wire.ts:109 (wired)                                                        |     – |     0 | medium   |
| D4  | A nested span's parent-fit priority overwrites its own span priority                        | apps/playground/src/blits/cueGroups.ts:163 (cueAll)                                                  |     1 |     3 | medium   |
| D5  | Wiring between blend members creates a shared anchor one member cannot resolve              | apps/playground/src/blits/wire.ts:80 (placed)                                                        |     – |     0 | medium   |
| D6  | An invalid blend member's cue error is attributed to the first member.                      | apps/playground/src/blits/cueGroups.ts:214 (cueMembers)                                              |     – |     0 | medium   |
| D7  | Extra fields in saved span hints can override unrelated cue settings.                       | apps/playground/src/blits/cueGroups.ts:163 (ready)                                                   |     1 |     2 | low      |
| D8  | A shared blend signal reports runtime faults only on the first member.                      | apps/playground/src/blits/cueGroups.ts:205 (cueMembers)                                              |     – |     0 | medium   |
| D9  | A queue span makes the stops of a blend play at different times                             | apps/playground/src/blits/cueGroups.ts:207 (cueAll.cueMembers)                                       |     – |     0 | medium   |
| D10 | A user role can collide with the full mix's generated blend role                            | apps/playground/src/blits/cueGroups.ts:207 (cueAll.cueMembers)                                       |     – |     0 | low      |
| D11 | Wiring a mark to a same-named item rejects valid cross-score anchors.                       | apps/playground/src/blits/wire.ts:76 (placed)                                                        |     1 |     3 | medium   |
| D12 | Setting an unused blend role can change another blend.                                      | apps/playground/src/blits/blend.ts:92 (setBlend)                                                     |     1 |     1 | low      |
| D13 | Wiring rejects an anchor with an independent fallback.                                      | apps/playground/src/blits/wire.ts:87 (placed)                                                        |     1 |     3 | medium   |
| D14 | Joining a blend can copy a self-referential anchor onto the joining voice.                  | apps/playground/src/blits/blend.ts:104 (withVoice)                                                   |     1 |     1 | medium   |
| D15 | Large fit lists throw during compilation.                                                   | apps/playground/src/blits/fit.ts:23 (fitOf)                                                          |     1 |     3 | low      |
| D16 | Sharing a blend mark can make a composition impossible to reload.                           | apps/playground/src/blits/blend.ts:61 (follow)                                                       |     2 |     2 | medium   |
| D17 | Blending a keys voice can copy its current-value option onto an incompatible patch.         | apps/playground/src/blits/blend.ts:61 (follow)                                                       |     2 |     1 | medium   |
| D18 | Blend cue order changes which voice answers a last-by-tag anchor.                           | apps/playground/src/blits/cueGroups.ts:224 (cueAll)                                                  |     3 |     1 | medium   |
| D19 | Wiring can miss a placement cycle that passes through a plain owner's end.                  | apps/playground/src/blits/wire.ts:87 (placed)                                                        |     3 |     1 | medium   |
| D20 | A broken blend member moves the other members away from their displayed stops               | apps/playground/src/blits/cueGroups.ts:174 (cueAll)                                                  |     – |     0 | medium   |
| D21 | A rejected blend member puts its cue error on the first member                              | apps/playground/src/blits/cueGroups.ts:196 (cueAll)                                                  |     – |     0 | medium   |
| D22 | Blend cue errors can leave playing members without tracks or handles in the editor          | apps/playground/src/blits/cueGroups.ts:189 (cueAll, cueMembers)                                      |     – |     0 | medium   |
| D23 | An invalid item reserves its name and prevents a valid item with the same name from cueing. | apps/playground/src/blits/cueGroups.ts:141 (cueAll, ready)                                           |     – |     0 | medium   |
| D24 | The reserved role `__proto__` cannot be made into a blend                                   | apps/playground/src/blits/blend.ts:81 (setBlend)                                                     |     – |     0 | medium   |
| D25 | Undeclared roles can be mistaken for blends                                                 | apps/playground/src/blits/blend.ts:36 (blendOf)                                                      |     – |     0 | medium   |
| D26 | Equivalent blend settings depend on JSON property order                                     | apps/playground/src/blits/blend.ts:46 (strayOf)                                                      |     – |     0 | medium   |
| D27 | A fit callback that returns undefined can abort layout.                                     | apps/playground/src/blits/cueGroups.ts:57 (groupSpecOf), apps/playground/src/blits/fit.ts:23 (fitOf) |     – |     0 | medium   |
