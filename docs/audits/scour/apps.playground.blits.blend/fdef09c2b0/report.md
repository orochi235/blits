# apps.playground.blits.blend: saturation

Repeated blind reviews of the area `apps.playground.blits.blend` (5 files, 528 lines) at the frozen commit
`fdef09c2b0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.16. `skulkr scour report apps.playground.blits.blend` rewrites this file from the ledger.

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
| all sources | Chao2     |         6 |       19 |        3.0 |   15.0 |    19.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                               | where                                                                                                | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A fit step's fault counter can overwrite a voice's counter                                                           | apps/playground/src/blits/cueGroups.ts:169 (cueAll, keep)                                            |     2 |     2 | low      |
| D2  | Dragging an announced mark creates an anchor to the diagram ID suffix                                                | apps/playground/src/blits/wire.ts:106 (wired)                                                        |     1 |     3 | medium   |
| D3  | Wiring a timing edge can create a placement cycle                                                                    | apps/playground/src/blits/wire.ts:109 (wired)                                                        |     – |     0 | medium   |
| D4  | A nested span's parent-fit priority overwrites its own span priority                                                 | apps/playground/src/blits/cueGroups.ts:163 (cueAll)                                                  |     1 |     3 | medium   |
| D5  | Wiring between blend members creates a shared anchor one member cannot resolve                                       | apps/playground/src/blits/wire.ts:80 (placed)                                                        |     – |     0 | medium   |
| D6  | An invalid blend member's cue error is attributed to the first member.                                               | apps/playground/src/blits/cueGroups.ts:214 (cueMembers)                                              |     – |     0 | medium   |
| D7  | Extra fields in saved span hints can override unrelated cue settings.                                                | apps/playground/src/blits/cueGroups.ts:163 (ready)                                                   |     1 |     2 | low      |
| D8  | A shared blend signal reports runtime faults only on the first member.                                               | apps/playground/src/blits/cueGroups.ts:205 (cueMembers)                                              |     – |     0 | medium   |
| D9  | A queue span makes the stops of a blend play at different times                                                      | apps/playground/src/blits/cueGroups.ts:207 (cueAll.cueMembers)                                       |     – |     0 | medium   |
| D10 | A user role can collide with the full mix's generated blend role                                                     | apps/playground/src/blits/cueGroups.ts:207 (cueAll.cueMembers)                                       |     – |     0 | low      |
| D11 | Wiring a mark to a same-named item rejects valid cross-score anchors.                                                | apps/playground/src/blits/wire.ts:76 (placed)                                                        |     1 |     3 | medium   |
| D12 | Setting an unused blend role can change another blend.                                                               | apps/playground/src/blits/blend.ts:92 (setBlend)                                                     |     1 |     1 | low      |
| D13 | Wiring rejects an anchor with an independent fallback.                                                               | apps/playground/src/blits/wire.ts:87 (placed)                                                        |     1 |     3 | medium   |
| D14 | Joining a blend can copy a self-referential anchor onto the joining voice.                                           | apps/playground/src/blits/blend.ts:104 (withVoice)                                                   |     1 |     1 | medium   |
| D15 | Large fit lists throw during compilation.                                                                            | apps/playground/src/blits/fit.ts:23 (fitOf)                                                          |     1 |     3 | low      |
| D16 | Sharing a blend mark can make a composition impossible to reload.                                                    | apps/playground/src/blits/blend.ts:61 (follow)                                                       |     2 |     2 | medium   |
| D17 | Blending a keys voice can copy its current-value option onto an incompatible patch.                                  | apps/playground/src/blits/blend.ts:61 (follow)                                                       |     2 |     1 | medium   |
| D18 | Blend cue order changes which voice answers a last-by-tag anchor.                                                    | apps/playground/src/blits/cueGroups.ts:224 (cueAll)                                                  |     3 |     1 | medium   |
| D19 | Wiring can miss a placement cycle that passes through a plain owner's end.                                           | apps/playground/src/blits/wire.ts:87 (placed)                                                        |     3 |     1 | medium   |
| D20 | A broken blend member moves the other members away from their displayed stops                                        | apps/playground/src/blits/cueGroups.ts:174 (cueAll)                                                  |     – |     0 | medium   |
| D21 | A rejected blend member puts its cue error on the first member                                                       | apps/playground/src/blits/cueGroups.ts:196 (cueAll)                                                  |     – |     0 | medium   |
| D22 | Blend cue errors can leave playing members without tracks or handles in the editor                                   | apps/playground/src/blits/cueGroups.ts:189 (cueAll, cueMembers)                                      |     – |     0 | medium   |
| D23 | An invalid item reserves its name and prevents a valid item with the same name from cueing.                          | apps/playground/src/blits/cueGroups.ts:141 (cueAll, ready)                                           |     – |     0 | medium   |
| D24 | The reserved role `__proto__` cannot be made into a blend                                                            | apps/playground/src/blits/blend.ts:81 (setBlend)                                                     |     – |     0 | medium   |
| D25 | Undeclared roles can be mistaken for blends                                                                          | apps/playground/src/blits/blend.ts:36 (blendOf)                                                      |     – |     0 | medium   |
| D26 | Equivalent blend settings depend on JSON property order                                                              | apps/playground/src/blits/blend.ts:46 (strayOf)                                                      |     – |     0 | medium   |
| D27 | A fit callback that returns undefined can abort layout.                                                              | apps/playground/src/blits/cueGroups.ts:57 (groupSpecOf), apps/playground/src/blits/fit.ts:23 (fitOf) |     – |     0 | medium   |
| D28 | An optional cyclic branch blocks an otherwise valid timing wire.                                                     | apps/playground/src/blits/anchor.ts:138 (waitsOnSelf)                                                |     – |     0 | medium   |
| D29 | A blend cannot be wired to a host mark named after one of its members.                                               | apps/playground/src/blits/anchor.ts:142 (waitsOnSelf)                                                |     – |     0 | medium   |
| D30 | The cycle checker misses a plain owner's dependency on its children.                                                 | apps/playground/src/blits/anchor.ts:158 (waitsOnSelf)                                                |     – |     0 | medium   |
| D31 | Moving the selected tag match can leave an anchor waiting on a missing mark.                                         | apps/playground/src/blits/anchor.ts:88 (losesAnchor)                                                 |     – |     0 | medium   |
| D32 | The wire cycle check uses row order for blend candidates that are cued together.                                     | apps/playground/src/blits/anchor.ts:133 (waitsOnSelf)                                                |     – |     0 | medium   |
| D33 | Placement JSON rejects empty-name queries that playback can resolve.                                                 | apps/playground/src/blits/anchor.ts:206 (queryFault)                                                 |     – |     0 | low      |
| D34 | A cyclic candidate causes the editor to reject a time-based query even when an independent candidate can satisfy it. | apps/playground/src/blits/anchor.ts:148 (waitsOnSelf)                                                |     – |     0 | medium   |
| D35 | The cycle checker reports a self-reference even when the query filters out the asker.                                | apps/playground/src/blits/anchor.ts:141 (waitsOnSelf)                                                |     – |     0 | low      |
| D36 | Wiring an announced mark can silently anchor to a voice with the same name.                                          | apps/playground/src/blits/anchor.ts:43 (markQueryFor)                                                |     – |     0 | medium   |
| D37 | Moving a backward voice into a span leaves it unplayable                                                             | apps/playground/src/blits/groupEdits.ts:12 (placedUnder)                                             |     – |     0 | medium   |
| D38 | Adding a level can create a duplicate name that prevents reloading                                                   | apps/playground/src/blits/edit.ts:91 (addLevel)                                                      |     – |     0 | medium   |
| D39 | A loaded backward span silently drops unrelated edits                                                                | apps/playground/src/blits/groupEdits.ts:115 (setGroup)                                               |     – |     0 | medium   |
| D40 | Moving a blend into a group can leave the stored voices out of cue order                                             | apps/playground/src/blits/groupEdits.ts:97 (joinGroup)                                               |     – |     0 | low      |
| D41 | Deleting a group leaves other clips waiting on its marks.                                                            | apps/playground/src/blits/groupEdits.ts:73 (deleteGroup)                                             |     – |     0 | medium   |
| D42 | Moving a clip into an owner can strand its sibling-scoped anchor.                                                    | apps/playground/src/blits/groupEdits.ts:98 (joinGroup)                                               |     – |     0 | medium   |
| D43 | Moving a blend into a group can reverse its stops                                                                    | apps/playground/src/blits/groupEdits.ts:97 (joinGroup)                                               |     – |     0 | medium   |
| D44 | Moving a reverse-playing voice into a span leaves it uncued.                                                         | apps/playground/src/blits/groupEdits.ts:14 (placedUnder)                                             |     – |     0 | medium   |
| D45 | Adding a level can make a loadable composition fail to reload                                                        | apps/playground/src/blits/edit.ts:93 (addLevel)                                                      |     – |     0 | low      |
| D46 | A combined reparent and kind change is rejected against the old parent                                               | apps/playground/src/blits/groupEdits.ts:115 (setGroup)                                               |     – |     0 | low      |
| D47 | Renaming a level can duplicate a displayed name when an imported name has padding.                                   | apps/playground/src/blits/edit.ts:104 (nameFree)                                                     |     – |     0 | medium   |
| D48 | Level validation accepts names that differ only in leading or trailing whitespace.                                   | apps/playground/src/blits/edit.ts:114 (levelsOk)                                                     |     – |     0 | low      |
| D49 | Turning a backward owner into a span leaves it unable to compile                                                     | apps/playground/src/blits/groupEdits.ts:113 (setGroup)                                               |     – |     0 | medium   |
| D50 | Moving a voice can create a cycle between two previously working anchors.                                            | apps/playground/src/blits/groupEdits.ts:119 (joinGroup)                                              |     – |     0 | medium   |
| D51 | Renaming a group strands voices anchored to its name                                                                 | apps/playground/src/blits/groupEdits.ts:147 (setGroup)                                               |     – |     0 | medium   |
| D52 | Dragging an announced mark to a grouped item creates a wait that cannot resolve                                      | apps/playground/src/blits/wire.ts:76 (placed)                                                        |     – |     0 | medium   |
| D53 | Timing drags can create anchor cycles that make a voice fail to cue                                                  | apps/playground/src/blits/wire.ts:109 (wired)                                                        |     – |     0 | medium   |
| D54 | Wiring one blend member to another installs a self-reference                                                         | apps/playground/src/blits/wire.ts:78 (placed)                                                        |     – |     0 | medium   |
| D55 | A timing wire can bind to a different voice with the same name.                                                      | apps/playground/src/blits/wire.ts:77 (placed)                                                        |     – |     0 | medium   |
| D56 | Enabling a blend can turn a valid anchor into a self-wait and silence the blend                                      | apps/playground/src/blits/blend.ts:92 (setBlend)                                                     |     – |     0 | medium   |
| D57 | Wiring a specific announcement can bind to a different announcement                                                  | apps/playground/src/blits/wire.ts:115 (wired)                                                        |     – |     0 | medium   |
| D58 | A voice cannot be wired to a host announcement with its own name                                                     | apps/playground/src/blits/wire.ts:76 (placed)                                                        |     – |     0 | medium   |
| D59 | Wiring rejects a valid dependency with an independent any branch                                                     | apps/playground/src/blits/wire.ts:87 (placed)                                                        |     – |     0 | medium   |
| D60 | A wire cannot use an explicitly named score to reach another group                                                   | apps/playground/src/blits/wire.ts:80 (placed)                                                        |     – |     0 | low      |
