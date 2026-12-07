# apps.playground.blits.spec: saturation

Repeated blind reviews of the area `apps.playground.blits.spec` (7 files, 807 lines) at the frozen commit
`28c6e86d43`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.12. `skulkr scour report apps.playground.blits.spec` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        6 |   6 |        6 |   6 |   0 |          – |      – |        – | $0.41 |    $0.07 |     2.9 |
|   2 | codex  |        6 |   5 |       11 |  10 |   1 |       22.3 |   11.3 |    69.4% | $0.44 |    $0.08 |     2.8 |
|   3 | codex  |        6 |   3 |       14 |  11 |   2 |       34.2 |   20.2 |    51.7% | $0.42 |    $0.09 |     2.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       14 |       34.2 |   20.2 |    51.7% |       – |
| all sources | Chao2     |         3 |       14 |        3.0 |   20.2 |    51.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                     | where                                               | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------|-----------------------------------------------------|------:|------:|----------|
| D1  | Course sampling skips a composition endpoint just past a 60 Hz frame                       | apps/playground/src/blits/course.ts:56 (frames)     |     1 |     1 | low      |
| D2  | Blend modes in score tracks use the default blue even when the stage uses the theme accent | apps/playground/src/blits/course.ts:135 (tracing)   |     1 |     3 | medium   |
| D3  | A generated blend role can absorb an unrelated voice with the same authored role           | apps/playground/src/blits/cueBlend.ts:35 (cueBlend) |     1 |     1 | medium   |
| D4  | Duplicate writes in an imported function patch fold the same value twice                   | apps/playground/src/blits/spec.ts:264 (patchOf)     |     1 |     1 | low      |
| D5  | A function patch with all write boxes unchecked compiles but fails to reload               | apps/playground/src/blits/spec.ts:264 (patchOf)     |     1 |     1 | medium   |
| D6  | A blend signal with a missing return silently disables every member                        | apps/playground/src/blits/cueBlend.ts:35 (cueBlend) |     1 |     1 | medium   |
| D7  | Function patches accept arrays where the authoring format requires packed RGB.             | apps/playground/src/blits/spec.ts:248 (patchOf)     |     2 |     1 | medium   |
| D8  | Score weights and color traces can be joined to a different sampling grid.                 | apps/playground/src/blits/course.ts:184 (tracksOf)  |     2 |     1 | low      |
| D9  | Soloing a member can change its blend share at the same frame.                             | apps/playground/src/blits/cueBlend.ts:38 (cueBlend) |     2 |     2 | medium   |
| D10 | The score turns a short rotation into a large reverse jump.                                | apps/playground/src/blits/course.ts:194 (tracksOf)  |     2 |     1 | medium   |
| D11 | An exception while reading a function patch result bypasses the voice fault counter.       | apps/playground/src/blits/spec.ts:248 (patchOf)     |     2 |     2 | medium   |
| D12 | One failed bulk pull erases every voice and group weight at that sample.                   | apps/playground/src/blits/course.ts:103 (weighing)  |     3 |     1 | medium   |
| D13 | An invalid function result still participates in a role handoff.                           | apps/playground/src/blits/spec.ts:260 (patchOf)     |     3 |     1 | medium   |
| D14 | A loaded empty role is silently stripped from plain voices.                                | apps/playground/src/blits/spec.ts:104 (specOf)      |     3 |     1 | low      |
