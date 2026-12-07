# apps.playground.blits.cueGroups: saturation

Repeated blind reviews of the area `apps.playground.blits.cueGroups` (8 files, 974 lines) at the frozen commit
`6e4e9b8bb2`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (8.9%). The next defect should cost about $0.30. `skulkr scour report apps.playground.blits.cueGroups` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  12 |       12 |  12 |   0 |          – |      – |        – | $0.33 |    $0.03 |     2.9 |
|   2 | codex  |       11 |   3 |       15 |   7 |   8 |       16.5 |    1.5 |     9.3% | $0.36 |    $0.05 |     2.5 |
|   3 | codex  |       13 |   5 |       20 |   9 |   6 |       24.5 |    4.5 |    15.0% | $0.38 |    $0.05 |     3.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         8 |       24 |       27.1 |    3.1 |     8.9% |       – |
| all sources | Chao2     |         8 |       24 |        3.0 |    3.1 |     8.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                         | where                                                                                                | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A color tween with a failing duration expression falls back to a vector                        | apps/playground/src/blits/spec.ts:149 (fallbackOf)                                                   |     1 |     3 | medium   |
| D2  | A blank score changes which voices can answer an anchor                                        | apps/playground/src/blits/spec.ts:112 (markInto)                                                     |     – |     0 | medium   |
| D3  | A solo blend can share a role with an unrelated voice                                          | apps/playground/src/blits/cueBlend.ts:39 (cueBlend)                                                  |     2 |     1 | medium   |
| D4  | A broken blend member moves the other members away from their displayed stops                  | apps/playground/src/blits/cueGroups.ts:174 (cueAll)                                                  |     1 |     3 | medium   |
| D5  | A rejected blend member puts its cue error on the first member                                 | apps/playground/src/blits/cueGroups.ts:196 (cueAll)                                                  |     3 |     1 | medium   |
| D6  | An invalid numeric color becomes an opaque black contribution                                  | apps/playground/src/blits/spec.ts:211 (patchOf)                                                      |     1 |     1 | medium   |
| D7  | Blend cue errors can leave playing members without tracks or handles in the editor             | apps/playground/src/blits/cueGroups.ts:189 (cueAll, cueMembers)                                      |     1 |     1 | medium   |
| D8  | Keyframe playback ignores the selected channel interpolation.                                  | apps/playground/src/blits/spec.ts:179 (patchOf)                                                      |     – |     0 | medium   |
| D9  | A valid scalar glide bounds option is rejected as a nonnumber.                                 | apps/playground/src/blits/spec.ts:253 (patchOf)                                                      |     1 |     2 | medium   |
| D10 | Solo mixes retain blend members that the full mix rejected.                                    | apps/playground/src/blits/cueBlend.ts:37 (cueBlend)                                                  |     – |     0 | medium   |
| D11 | Color functions that return nonfinite values contribute black without raising a runtime fault. | apps/playground/src/blits/spec.ts:158 (mixedDelta)                                                   |     1 |     2 | medium   |
| D12 | An invalid item reserves its name and prevents a valid item with the same name from cueing.    | apps/playground/src/blits/cueGroups.ts:141 (cueAll, ready)                                           |     3 |     1 | medium   |
| D13 | The replace-color documentation promises a weighted fade, but the color switches abruptly.     | apps/playground/src/blits/kit.ts:125 (ColorRuleSpec)                                                 |     – |     0 | low      |
| D14 | Solo tracks omit numeric channels set to Last.                                                 | apps/playground/src/blits/course.ts:78 (coursesOf)                                                   |     1 |     3 | medium   |
| D15 | Recomputing tracks can block the editor on supported large compositions.                       | apps/playground/src/blits/course.ts:49 (coursesOf)                                                   |     – |     0 | medium   |
| D16 | Course sampling leaves the final partial frame unrepresented.                                  | apps/playground/src/blits/course.ts:41 (coursesOf)                                                   |     – |     0 | medium   |
| D17 | Bare groups can show full course weight before starting.                                       | apps/playground/src/blits/course.ts:54 (coursesOf)                                                   |     – |     0 | medium   |
| D18 | A failed solo pull can throw out of track generation.                                          | apps/playground/src/blits/course.ts:59 (coursesOf)                                                   |     1 |     2 | medium   |
| D19 | The reserved role `__proto__` cannot be made into a blend                                      | apps/playground/src/blits/blend.ts:81 (setBlend)                                                     |     1 |     3 | medium   |
| D20 | Undeclared roles can be mistaken for blends                                                    | apps/playground/src/blits/blend.ts:36 (blendOf)                                                      |     1 |     2 | medium   |
| D21 | Equivalent blend settings depend on JSON property order                                        | apps/playground/src/blits/blend.ts:46 (strayOf)                                                      |     1 |     2 | medium   |
| D22 | A fit callback that returns undefined can abort layout.                                        | apps/playground/src/blits/cueGroups.ts:57 (groupSpecOf), apps/playground/src/blits/fit.ts:23 (fitOf) |     1 |     3 | medium   |
| D23 | Sparse vector results pass motion and patch value validation.                                  | apps/playground/src/blits/spec.ts:144 (refusalOf)                                                    |     2 |     2 | medium   |
| D24 | A target expression can silently select subjects it meant to exclude.                          | apps/playground/src/blits/spec.ts:76 (specOf)                                                        |     2 |     1 | low      |
| D25 | An unwritten color can appear as a changing color track                                        | apps/playground/src/blits/course.ts:64 (coursesOf)                                                   |     3 |     1 | low      |
| D26 | The score sampler creates unnamed mixes                                                        | apps/playground/src/blits/course.ts:32 (coursesOf)                                                   |     3 |     1 | low      |
| D27 | A fit step's fault counter can overwrite a voice's counter                                     | apps/playground/src/blits/cueGroups.ts:169 (cueAll, keep)                                            |     3 |     1 | low      |
