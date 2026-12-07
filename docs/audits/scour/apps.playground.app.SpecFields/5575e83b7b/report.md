# apps.playground.app.SpecFields: saturation

Repeated blind reviews of the area `apps.playground.app.SpecFields` (9 files, 984 lines) at the frozen commit
`5575e83b7b`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: D2 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.27. `skulkr scour report apps.playground.app.SpecFields` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       14 |  14 |       14 |  14 |   0 |          – |      – |        – | $0.42 |    $0.03 |     3.3 |
|   2 | codex  |       10 |   2 |       16 |   8 |   8 |       18.0 |    2.0 |    11.1% | $0.35 |    $0.05 |     2.8 |
|   3 | codex  |       11 |   3 |       19 |   8 |   6 |       22.6 |    3.6 |    13.1% | $0.28 |    $0.06 |     2.3 |
|   4 | codex  |       11 |   0 |       19 |   6 |   3 |       23.5 |    4.5 |     9.8% | $0.34 |    $0.07 |     2.5 |
|   5 | codex  |        9 |   0 |       19 |   6 |   2 |       26.2 |    7.2 |     9.4% | $0.21 |    $0.08 |     1.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       19 |       25.3 |    6.3 |     9.9% |       – |
| all sources | Chao2     |         6 |       19 |        5.0 |    6.3 |     9.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                         | where                                                            | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------|------------------------------------------------------------------|------:|------:|----------|
| D1  | The anchor insertion menu erases an existing anchor on the opposite edge                       | apps/playground/src/app/AnchorRow.tsx:49 (AnchorRow)             |     1 |     2 | medium   |
| D2  | Anchor presets with no voice dependency are disabled when there is no other voice              | apps/playground/src/app/AnchorRow.tsx:44 (AnchorRow)             |     1 |     5 | medium   |
| D3  | Suggested anchors can name voices outside the lookup scope                                     | apps/playground/src/app/AnchorRow.tsx:20 (AnchorRow)             |     1 |     5 | medium   |
| D4  | Voice names with quotes or backslashes break the anchor placeholder                            | apps/playground/src/app/AnchorRow.tsx:34 (AnchorRow)             |     1 |     4 | low      |
| D5  | Reverting invalid anchor text leaves a parse error on valid JSON                               | apps/playground/src/app/AnchorRow.tsx:19 (AnchorRow)             |     1 |     4 | medium   |
| D6  | Blend stop readouts count voices playback has skipped                                          | apps/playground/src/app/BlendField.tsx:27 (BlendRow)             |     1 |     4 | medium   |
| D7  | A blank blend editor silently keeps running the old signal                                     | apps/playground/src/app/BlendField.tsx:45 (BlendRow)             |     1 |     4 | medium   |
| D8  | The follow-a-level weight preset silently mutes voices without a mouse level                   | apps/playground/src/app/WeightField.tsx:9 (WeightRow)            |     1 |     4 | medium   |
| D9  | Whitespace-only optional expressions disable the voice instead of clearing the field           | apps/playground/src/app/SpecFields.tsx:233 (CodeRow)             |     1 |     1 | medium   |
| D10 | Unrelated release events split one spinner hold into multiple undo steps                       | apps/playground/src/app/drafting.ts:41 (settleOnEnd)             |     1 |     3 | medium   |
| D11 | An active burst can leave another composition's draft unrecorded                               | apps/playground/src/app/drafting.ts:28 (settleOnEnd)             |     1 |     5 | low      |
| D12 | Switching a numeric weight to signal resets it to full weight                                  | apps/playground/src/app/WeightField.tsx:37 (WeightRow)           |     1 |     1 | medium   |
| D13 | The start control accepts edits that a start anchor overrides                                  | apps/playground/src/app/SpecFields.tsx:314 (sharedNodes)         |     1 |     1 | medium   |
| D14 | The fit readout forces the whole Voice pane to scroll sideways at narrow widths                | apps/playground/src/app/Group.module.css:125 (fit result layout) |     1 |     4 | low      |
| D15 | Re-inserting the saved anchor can clear the parse error while leaving rejected text displayed. | apps/playground/src/app/AnchorRow.tsx:23 (AnchorRow)             |     2 |     2 | medium   |
| D16 | The fit menu marks a saved default pipeline as custom when its steps contain extra fields.     | apps/playground/src/app/FitSteps.tsx:37 (same)                   |     2 |     1 | low      |
| D17 | The anchor menu offers start placements that a span child cannot play.                         | apps/playground/src/app/AnchorRow.tsx:49 (AnchorRow)             |     3 |     3 | medium   |
| D18 | Expression rows commit on idle despite their documented commit behavior.                       | apps/playground/src/app/SpecFields.tsx:213 (ExprRow)             |     3 |     1 | low      |
| D19 | A blend expression's runtime error is invisible from the other blend members.                  | apps/playground/src/app/BlendField.tsx:30 (BlendRow)             |     3 |     1 | medium   |
