# apps.playground.app.SpecFields: saturation

Repeated blind reviews of the area `apps.playground.app.SpecFields` (7 files, 984 lines) at the frozen commit
`5575e83b7b`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.94). The next defect should cost about $0.40. `skulkr ledger report apps.playground.app.SpecFields` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       14 |  12 |       14 |  14 |   0 |          – |      – |        – | $0.42 |    $0.03 |     3.3 |
|   2 | codex  |       10 |   2 |       16 |   8 |   8 |       18.0 |    2.0 |    11.1% | $0.35 |    $0.05 |     2.8 |
|   3 | codex  |       11 |   3 |       19 |   8 |   6 |       22.6 |    3.6 |    13.1% | $0.28 |    $0.06 |     2.3 |
|   4 | codex  |       11 |   0 |       19 |   6 |   3 |       23.5 |    4.5 |     9.8% | $0.34 |    $0.07 |     2.5 |
|   5 | codex  |        9 |   0 |       19 |   6 |   2 |       26.2 |    7.2 |     9.4% | $0.21 |    $0.08 |     1.7 |
|   6 | codex  |        7 |   7 |       26 |  13 |   2 |       61.2 |   35.2 |    19.8% | $0.32 |    $0.07 |     2.6 |
|   7 | codex  |        6 |   3 |       29 |  13 |   5 |       43.5 |   14.5 |    16.9% | $0.35 |    $0.08 |     2.4 |
|   8 | codex  |        7 |   3 |       32 |  14 |   5 |       49.1 |   17.1 |    16.9% | $0.27 |    $0.08 |     1.8 |
|   9 | codex  |        7 |   1 |       33 |  12 |   7 |       42.1 |    9.1 |    12.8% | $0.34 |    $0.09 |     2.5 |
|  10 | codex  |        7 |   3 |       36 |  14 |   7 |       48.6 |   12.6 |    14.2% | $0.31 |    $0.09 |     2.2 |
|  11 | codex  |        4 |   4 |       40 |  18 |   7 |       61.0 |   21.0 |    18.0% | $0.34 |    $0.09 |     2.2 |
|  12 | codex  |        5 |   3 |       43 |  19 |   9 |       61.4 |   18.4 |    17.9% | $0.38 |    $0.09 |     2.7 |
|  13 | codex  |        4 |   1 |       44 |  18 |  10 |       59.0 |   15.0 |    16.2% | $0.42 |    $0.10 |     2.9 |
|  14 | codex  |        4 |   1 |       45 |  18 |  10 |       60.0 |   15.0 |    15.6% | $0.35 |    $0.10 |     2.7 |
|  15 | codex  |        4 |   0 |       45 |  16 |  10 |       56.9 |   11.9 |    13.4% | $0.35 |    $0.11 |     2.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        9 |        9.5 |    0.5 |     5.4% |       – |
| all sources | Chao2     |        16 |       45 |       15.0 |   13.3 |    13.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                 | where                                                            | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------|------:|------:|----------|
| D1  | The anchor insertion menu erases an existing anchor on the opposite edge                                                               | apps/playground/src/app/AnchorRow.tsx:49 (AnchorRow)             |     1 |     2 | medium   |
| D2  | Anchor presets with no voice dependency are disabled when there is no other voice                                                      | apps/playground/src/app/AnchorRow.tsx:44 (AnchorRow)             |     1 |     5 | medium   |
| D3  | Suggested anchors can name voices outside the lookup scope                                                                             | apps/playground/src/app/AnchorRow.tsx:20 (AnchorRow)             |     1 |     5 | medium   |
| D4  | Voice names with quotes or backslashes break the anchor placeholder                                                                    | apps/playground/src/app/AnchorRow.tsx:34 (AnchorRow)             |     1 |     4 | low      |
| D5  | Reverting invalid anchor text leaves a parse error on valid JSON                                                                       | apps/playground/src/app/AnchorRow.tsx:19 (AnchorRow)             |     1 |     4 | medium   |
| D6  | Blend stop readouts count voices playback has skipped                                                                                  | apps/playground/src/app/BlendField.tsx:27 (BlendRow)             |     1 |     4 | medium   |
| D7  | A blank blend editor silently keeps running the old signal                                                                             | apps/playground/src/app/BlendField.tsx:45 (BlendRow)             |     1 |     4 | medium   |
| D8  | The follow-a-level weight preset silently mutes voices without a mouse level                                                           | apps/playground/src/app/WeightField.tsx:9 (WeightRow)            |     1 |     4 | medium   |
| D9  | Whitespace-only optional expressions disable the voice instead of clearing the field                                                   | apps/playground/src/app/SpecFields.tsx:233 (CodeRow)             |     1 |     1 | medium   |
| D10 | Unrelated release events split one spinner hold into multiple undo steps                                                               | apps/playground/src/app/drafting.ts:41 (settleOnEnd)             |     1 |     3 | medium   |
| D11 | An active burst can leave another composition's draft unrecorded                                                                       | apps/playground/src/app/drafting.ts:28 (settleOnEnd)             |     1 |     5 | low      |
| D12 | Switching a numeric weight to signal resets it to full weight                                                                          | apps/playground/src/app/WeightField.tsx:37 (WeightRow)           |     1 |     1 | medium   |
| D13 | The start control accepts edits that a start anchor overrides                                                                          | apps/playground/src/app/SpecFields.tsx:314 (sharedNodes)         |     1 |     1 | medium   |
| D14 | The fit readout forces the whole Voice pane to scroll sideways at narrow widths                                                        | apps/playground/src/app/Group.module.css:125 (fit result layout) |     1 |     4 | low      |
| D15 | Re-inserting the saved anchor can clear the parse error while leaving rejected text displayed.                                         | apps/playground/src/app/AnchorRow.tsx:23 (AnchorRow)             |     2 |     2 | medium   |
| D16 | The fit menu marks a saved default pipeline as custom when its steps contain extra fields.                                             | apps/playground/src/app/FitSteps.tsx:37 (same)                   |     2 |     1 | low      |
| D17 | The anchor menu offers start placements that a span child cannot play.                                                                 | apps/playground/src/app/AnchorRow.tsx:49 (AnchorRow)             |     3 |     3 | medium   |
| D18 | Expression rows commit on idle despite their documented commit behavior.                                                               | apps/playground/src/app/SpecFields.tsx:213 (ExprRow)             |     3 |     1 | low      |
| D19 | A blend expression's runtime error is invisible from the other blend members.                                                          | apps/playground/src/app/BlendField.tsx:30 (BlendRow)             |     3 |     1 | medium   |
| D20 | Fold state retains IDs from every composition opened                                                                                   | apps/playground/src/app/useScore.ts:16 (useScore)                |     – |     0 | low      |
| D21 | The score preview creates an unnamed mix                                                                                               | apps/playground/src/app/useScore.ts:17 (useScore)                |     – |     0 | low      |
| D22 | The pane resize handles keep moving their reported values after their seams stop moving                                                | apps/playground/src/app/Layout.tsx:70 (Layout)                   |     6 |     5 | medium   |
| D23 | Undo can leave an anchor parse error attached to valid JSON                                                                            | apps/playground/src/app/AnchorRow.tsx:24 (AnchorRow)             |     6 |     5 | low      |
| D24 | Anchor presets can offer an edit that silently fails for a blended clip                                                                | apps/playground/src/app/AnchorRow.tsx:66 (AnchorRow)             |     6 |     2 | medium   |
| D25 | A span offers order changes that cannot be applied while it holds a blend                                                              | apps/playground/src/app/SpanFields.tsx:26 (spanGroup)            |     6 |     3 | medium   |
| D26 | The freeze selector reports none when the clip inherits a freeze                                                                       | apps/playground/src/app/SpecFields.tsx:376 (sharedConfig)        |     6 |     1 | medium   |
| D27 | Fault counters report exceptions for callbacks that returned normally                                                                  | apps/playground/src/app/SpecFields.tsx:326 (FaultLine)           |     6 |     1 | low      |
| D28 | A one-member blend shows a stop even though its full weight is independent of the selector                                             | apps/playground/src/app/BlendField.tsx:42 (BlendRow)             |     6 |     2 | low      |
| D29 | Anchor presets offer voices that were omitted from the mix as wait targets                                                             | apps/playground/src/app/AnchorRow.tsx:26 (AnchorRow)             |     7 |     2 | medium   |
| D30 | Editing start moves valid pre-roll times to zero                                                                                       | apps/playground/src/app/SpecFields.tsx:386 (writtenShared)       |     7 |     3 | medium   |
| D31 | Both unblend controls silently fail when unblending would retarget a mark query                                                        | apps/playground/src/app/BlendField.tsx:53 (BlendRow)             |     7 |     2 | medium   |
| D32 | The anchor menu can strand a voice on a mark its suggested voice never emits                                                           | apps/playground/src/app/AnchorRow.tsx:27 (AnchorRow)             |     8 |     1 | medium   |
| D33 | The anchor field recommends a placement that it rejects under a span                                                                   | apps/playground/src/app/AnchorRow.tsx:54 (AnchorRow)             |     8 |     1 | low      |
| D34 | Voice expression rows require Enter or blur despite the documented idle commit                                                         | apps/playground/src/app/SpecFields.tsx:239 (ExprRow)             |     8 |     2 | low      |
| D35 | Fit readout shows infinite overrun as "none"                                                                                           | apps/playground/src/app/FitReadout.tsx:14 (FitReadout)           |     9 |     1 | low      |
| D36 | The anchor menu offers a blend member as an anchor target for its own blend                                                            | apps/playground/src/app/AnchorRow.tsx:27 (AnchorRow)             |    10 |     1 | medium   |
| D37 | The blend stop readout rounds the values it labels as full weight, so the stop shown is not exactly where the member has full weight   | apps/playground/src/app/BlendField.tsx:42 (BlendRow)             |    10 |     1 | low      |
| D38 | The delete row protects anchor dependencies only for groups, so deleting a non-group voice that other anchors depend on is not guarded | apps/playground/src/app/SpecFields.tsx:275 (DeleteButton)        |    10 |     1 | medium   |
| D39 | A newly opened score draws the previous score's curves for reused voice IDs                                                            | apps/playground/src/app/useCourses.ts:67 (useCourses)            |     – |     0 | medium   |
| D40 | Score-track replay can stall throughout continuous playback                                                                            | apps/playground/src/app/useCourses.ts:10 (idle)                  |     – |     0 | low      |
| D41 | Late replay results can publish tracks for a subject that is no longer picked                                                          | apps/playground/src/app/useCourses.ts:66 (useCourses)            |     – |     0 | low      |
| D42 | Fold state retains IDs from every composition opened                                                                                   | apps/playground/src/app/useScore.ts:16 (useScore)                |     – |     0 | low      |
| D43 | The score preview creates an unnamed mix                                                                                               | apps/playground/src/app/useScore.ts:17 (useScore)                |     – |     0 | low      |
| D44 | The anchor menu offers to start after a voice that repeats forever                                                                     | apps/playground/src/app/AnchorRow.tsx:33 (AnchorRow)             |    11 |     3 | medium   |
| D45 | The anchor clear button can silently do nothing                                                                                        | apps/playground/src/app/AnchorRow.tsx:90 (AnchorRow)             |    11 |     4 | medium   |
| D46 | The "beat" anchor preset can wait for a voice instead of the announced mark                                                            | apps/playground/src/app/AnchorRow.tsx:32 (AnchorRow)             |    11 |     2 | medium   |
| D47 | An end preset can preserve an invalid start anchor under a span                                                                        | apps/playground/src/app/AnchorRow.tsx:32 (AnchorRow)             |    11 |     2 | low      |
| D48 | The freeze selector saves a setting that motion voices ignore                                                                          | apps/playground/src/app/SpecFields.tsx:188 (FreezeRow)           |    12 |     3 | low      |
| D49 | Fit readings wrap as their values change at narrow panel widths                                                                        | apps/playground/src/app/Group.module.css:125 (.result)           |    12 |     3 | low      |
| D50 | A drag preview switches compositions when an opening finishes mid-gesture                                                              | apps/playground/src/app/useScore.ts:53 (useScore)                |    12 |     1 | medium   |
| D51 | The beat anchor preset is offered in a composition that has no beat, so the voice it is applied to can stay pending                    | apps/playground/src/app/AnchorRow.tsx:33 (AnchorRow)             |    13 |     1 | medium   |
| D52 | A span's sole child gets an anchor example that cannot resolve                                                                         | apps/playground/src/app/AnchorRow.tsx:41 (AnchorRow)             |    14 |     2 | low      |
