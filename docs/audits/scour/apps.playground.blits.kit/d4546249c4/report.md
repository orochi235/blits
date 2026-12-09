# apps.playground.blits.kit: saturation

Repeated blind reviews of the area `apps.playground.blits.kit` (6 files, 728 lines) at the frozen commit
`d4546249c4`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.26. `skulkr scour report apps.playground.blits.kit` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   6 |        6 |   6 |   0 |          – |      – |        – | $0.39 |    $0.06 |     2.4 |
|   2 | codex  |        5 |   2 |        8 |   4 |   4 |        9.0 |    1.0 |    11.1% | $0.31 |    $0.09 |     2.0 |
|   3 | codex  |        4 |   1 |        9 |   5 |   0 |       15.7 |    6.7 |    23.5% | $0.39 |    $0.12 |     2.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |         6 |       14 |        3.0 |    7.5 |    17.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                            | where                                                                                                        | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A fit step's fault counter can overwrite a voice's counter                                                        | apps/playground/src/blits/cueGroups.ts:169 (cueAll, keep)                                                    |     – |     0 | low      |
| D2  | A nested span's parent-fit priority overwrites its own span priority                                              | apps/playground/src/blits/cueGroups.ts:163 (cueAll)                                                          |     1 |     3 | medium   |
| D3  | An invalid blend member's cue error is attributed to the first member.                                            | apps/playground/src/blits/cueGroups.ts:214 (cueMembers)                                                      |     – |     0 | medium   |
| D4  | Extra fields in saved span hints can override unrelated cue settings.                                             | apps/playground/src/blits/cueGroups.ts:163 (ready)                                                           |     – |     0 | low      |
| D5  | A shared blend signal reports runtime faults only on the first member.                                            | apps/playground/src/blits/cueGroups.ts:205 (cueMembers)                                                      |     – |     0 | medium   |
| D6  | A queue span makes the stops of a blend play at different times                                                   | apps/playground/src/blits/cueGroups.ts:207 (cueAll.cueMembers)                                               |     – |     0 | medium   |
| D7  | A user role can collide with the full mix's generated blend role                                                  | apps/playground/src/blits/cueGroups.ts:207 (cueAll.cueMembers)                                               |     – |     0 | low      |
| D8  | Large fit lists throw during compilation.                                                                         | apps/playground/src/blits/fit.ts:23 (fitOf)                                                                  |     – |     0 | low      |
| D9  | Blend cue order changes which voice answers a last-by-tag anchor.                                                 | apps/playground/src/blits/cueGroups.ts:224 (cueAll)                                                          |     – |     0 | medium   |
| D10 | A broken blend member moves the other members away from their displayed stops                                     | apps/playground/src/blits/cueGroups.ts:174 (cueAll)                                                          |     – |     0 | medium   |
| D11 | A rejected blend member puts its cue error on the first member                                                    | apps/playground/src/blits/cueGroups.ts:196 (cueAll)                                                          |     – |     0 | medium   |
| D12 | Blend cue errors can leave playing members without tracks or handles in the editor                                | apps/playground/src/blits/cueGroups.ts:189 (cueAll, cueMembers)                                              |     – |     0 | medium   |
| D13 | An invalid item reserves its name and prevents a valid item with the same name from cueing.                       | apps/playground/src/blits/cueGroups.ts:141 (cueAll, ready)                                                   |     – |     0 | medium   |
| D14 | A fit callback that returns undefined can abort layout.                                                           | apps/playground/src/blits/cueGroups.ts:57 (groupSpecOf), apps/playground/src/blits/fit.ts:23 (fitOf)         |     – |     0 | medium   |
| D15 | The read-back panel can throw before displaying a captured read error                                             | apps/playground/src/blits/readBack.ts:44 (restOf)                                                            |     – |     0 | low      |
| D16 | A large trace-ahead value can block the playground on every frame                                                 | apps/playground/src/blits/readBack.ts:29 (traceAhead)                                                        |     – |     0 | medium   |
| D17 | A failed in-place pull can overwrite part of the previous frame.                                                  | apps/playground/src/blits/playerColumns.ts:45 (tryPull)                                                      |     1 |     3 | low      |
| D18 | A successful subject probe can be paired with stale weights                                                       | apps/playground/src/blits/playerColumns.ts:85 (sampleOf)                                                     |     2 |     1 | medium   |
| D19 | A fit step and an item can overwrite each other's runtime faults                                                  | apps/playground/src/blits/cueGroups.ts:188 (cueAll)                                                          |     – |     0 | low      |
| D20 | A nested span's parent-facing priority overwrites its own budget priority                                         | apps/playground/src/blits/cueGroups.ts:170 (cueAll)                                                          |     1 |     3 | medium   |
| D21 | Group and blend signal outputs bypass the ordinary voice weight check                                             | apps/playground/src/blits/cueGroups.ts:53 (groupSpecOf), apps/playground/src/blits/cueGroups.ts:217 (cueAll) |     – |     0 | medium   |
| D22 | A large loaded fit pipeline can abort the entire composition compile                                              | apps/playground/src/blits/fit.ts:23 (fitOf)                                                                  |     – |     0 | low      |
| D23 | A user role can accidentally fold together with an unrelated blend.                                               | apps/playground/src/blits/cueGroups.ts:221 (cueAll / cueMembers)                                             |     – |     0 | low      |
| D24 | A blend-wide cue error leaves other uncued members looking valid.                                                 | apps/playground/src/blits/cueGroups.ts:219 (cueMembers)                                                      |     – |     0 | medium   |
| D25 | A wave in a blend prevents the other members' solos from being cued.                                              | apps/playground/src/blits/cueBlend.ts:44 (silent)                                                            |     1 |     3 | medium   |
| D26 | Retargeting a blended motion throws when the live edit reaches a silent solo copy.                                | apps/playground/src/blits/cueBlend.ts:44 (silent)                                                            |     1 |     1 | medium   |
| D27 | An in-place pull can reject a valid tightly sized color output.                                                   | apps/playground/src/blits/playerColumns.ts:47 (tryPull)                                                      |     1 |     1 | low      |
| D28 | Ordered color rules ignore the fifth overlapping color voice.                                                     | apps/playground/src/blits/kit.ts:163 (colorChannel)                                                          |     2 |     1 | medium   |
| D29 | Anchors that select a blend member by its written channel fail to resolve in solos.                               | apps/playground/src/blits/cueBlend.ts:44 (silent)                                                            |     3 |     1 | medium   |
| D30 | When a blend member fails to prepare, it reserves its name even though the blend is never cued                    | apps/playground/src/blits/cueGroups.ts:214 (cueMembers)                                                      |     – |     0 | low      |
| D31 | When the mixer rejects one blend member, the other blend members are left out of the cue but carry no error mark. | apps/playground/src/blits/cueGroups.ts:257 (cueAll)                                                          |     – |     0 | medium   |
| D32 | An around-based stagger preview treats every plotted position as missing.                                         | apps/playground/src/blits/stamps.ts:61 (delaysOf)                                                            |     – |     0 | medium   |
| D33 | A dynamic radius causes the pointer's circle collection to grow without bound.                                    | apps/playground/src/blits/pointer.ts:37 (Pointer.aroundIn)                                                   |     – |     0 | medium   |
| D34 | An invalid easing leaves an unused circle behind on every retry.                                                  | apps/playground/src/blits/pointer.ts:45 (Pointer.aroundIn)                                                   |     – |     0 | medium   |
| D35 | Escaped around identifiers compile without plotting subjects.                                                     | apps/playground/src/blits/pointer.ts:61 (namesAround)                                                        |     – |     0 | low      |
| D36 | An easing literal in a weight allocates a permanent pointer circle on every read.                                 | apps/playground/src/blits/pointer.ts:42 (Pointer.aroundIn)                                                   |     – |     0 | medium   |
| D37 | Reapplying delay stamps duplicates the spread parameter.                                                          | apps/playground/src/blits/stamps.ts:92 (stampDelays)                                                         |     – |     0 | low      |
| D38 | A line break before an around argument list disables pointer weights                                              | apps/playground/src/blits/pointer.ts:45 (usesAround)                                                         |     – |     0 | medium   |
| D39 | A weight that constructs around on each read leaks circles                                                        | apps/playground/src/blits/pointer.ts:36 (Pointer.aroundIn)                                                   |     – |     0 | medium   |
| D40 | Aliasing around disables its subject positions.                                                                   | apps/playground/src/blits/pointer.ts:45 (usesAround)                                                         |     – |     0 | medium   |
| D41 | A NaN voice weight masks valid weights on the same channel                                                        | apps/playground/src/blits/stamps.ts:19 (stampWeights)                                                        |     – |     0 | low      |
| D42 | Restamping a broken stagger preserves the old delay preview.                                                      | apps/playground/src/blits/stamps.ts:93 (stampDelays)                                                         |     – |     0 | low      |
| D43 | Building a flow preview broadcasts a spurious mix lifecycle to the debug panel                                    | apps/playground/src/blits/stamps.ts:63 (previewScopeOf)                                                      |     – |     0 | low      |
