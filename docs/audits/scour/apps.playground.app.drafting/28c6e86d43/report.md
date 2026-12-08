# apps.playground.app.drafting: saturation

Repeated blind reviews of the area `apps.playground.app.drafting` (8 files, 964 lines) at the frozen commit
`28c6e86d43`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.23. `skulkr scour report apps.playground.app.drafting` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        9 |   9 |        9 |   9 |   0 |          – |      – |        – | $0.40 |    $0.04 |     2.9 |
|   2 | codex  |        7 |   3 |       12 |   8 |   4 |       16.0 |    4.0 |    25.0% | $0.28 |    $0.06 |     2.2 |
|   3 | codex  |        9 |   3 |       15 |   9 |   2 |       28.5 |   13.5 |    29.5% | $0.34 |    $0.07 |     2.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |         8 |       24 |        3.0 |   10.6 |    16.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                     | where                                                         | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------|---------------------------------------------------------------|------:|------:|----------|
| D1  | An unreadable file produces an unhandled rejection                                         | apps/playground/src/app/FileButtons.tsx:27 (FileButtons)      |     1 |     3 | medium   |
| D2  | A slow first file open can overwrite a later successful open                               | apps/playground/src/app/FileButtons.tsx:25 (FileButtons)      |     1 |     3 | low      |
| D3  | Default fold rules can be marked as changed based on JSON key order                        | apps/playground/src/app/RulesPanel.tsx:33 (same)              |     – |     0 | low      |
| D4  | Moving a blend into a group can reverse its stops                                          | apps/playground/src/app/VoiceColumn.tsx:99 (VoiceColumn)      |     – |     0 | medium   |
| D5  | The follow-a-level weight preset silently mutes voices without a mouse level               | apps/playground/src/app/WeightField.tsx:9 (WeightRow)         |     – |     0 | medium   |
| D6  | Unrelated release events split one spinner hold into multiple undo steps                   | apps/playground/src/app/drafting.ts:41 (settleOnEnd)          |     – |     0 | medium   |
| D7  | An active burst can leave another composition's draft unrecorded                           | apps/playground/src/app/drafting.ts:28 (settleOnEnd)          |     – |     0 | low      |
| D8  | Switching a numeric weight to signal resets it to full weight                              | apps/playground/src/app/WeightField.tsx:37 (WeightRow)        |     2 |     1 | medium   |
| D9  | The fit menu marks a saved default pipeline as custom when its steps contain extra fields. | apps/playground/src/app/FitSteps.tsx:37 (same)                |     – |     0 | low      |
| D10 | Nested drafting records edits before the outer draft ends                                  | apps/playground/src/app/edits.ts:49 (createEdits)             |     – |     0 | low      |
| D11 | Opening a link during a pending draft loses the visible edit from undo                     | apps/playground/src/app/useComposition.ts:43 (useComposition) |     – |     0 | low      |
| D12 | Sharing from the debug view drops the flag that opens the debug panel.                     | apps/playground/src/app/useComposition.ts:56 (useComposition) |     – |     0 | low      |
| D13 | Opening a file can absorb the draft that was visible before it.                            | apps/playground/src/app/VoiceColumn.tsx:78 (VoiceColumn)      |     1 |     3 | medium   |
| D14 | A bounds field that disappears can overwrite the composition opened from a link.           | apps/playground/src/app/RulesPanel.tsx:78 (RulesPanel)        |     1 |     1 | medium   |
| D15 | Removing a fit cap input can restore the previous pipeline.                                | apps/playground/src/app/FitSteps.tsx:99 (FitRow)              |     1 |     2 | medium   |
| D16 | Tearing down the numeric weight field can undo the switch to a signal.                     | apps/playground/src/app/WeightField.tsx:58 (WeightRow)        |     1 |     1 | medium   |
| D17 | Seeking to the end of a looping keys timeline lands on its first key.                      | apps/playground/src/app/VoiceColumn.tsx:146 (VoiceColumn)     |     1 |     1 | medium   |
| D18 | A wheel step and a subsequent key press are grouped into the same undo burst.              | apps/playground/src/app/drafting.ts:52 (settleOnEnd)          |     1 |     1 | medium   |
| D19 | Clearing the history leaves a draft undoable.                                              | apps/playground/src/app/edits.ts:82 (createEdits)             |     1 |     3 | medium   |
| D20 | Resetting an already-default fold rule consumes an undo step.                              | apps/playground/src/app/RulesPanel.tsx:113 (RulesPanel.back)  |     2 |     1 | low      |
| D21 | An interrupted pointer burst can merge with the next spinner gesture.                      | apps/playground/src/app/drafting.ts:21 (settleOnEnd)          |     2 |     2 | low      |
| D22 | A second key's spinner burst can remain pending after release.                             | apps/playground/src/app/drafting.ts:59 (settleOnEnd)          |     3 |     1 | low      |
| D23 | The number field cannot author weights that change the shape of a fade.                    | apps/playground/src/app/WeightField.tsx:55 (WeightRow)        |     3 |     1 | medium   |
| D24 | A numeric rule with extra file metadata can lose its bounds editors.                       | apps/playground/src/app/RulesPanel.tsx:86 (RulesPanel)        |     3 |     1 | low      |
| D25 | Changing the Events tag discards live changes to the score                                 | apps/playground/src/app/EventsPanel.tsx:131 (EventsPanel)     |     – |     0 | medium   |
| D26 | A valid patch event can crash the Events panel                                             | apps/playground/src/app/EventsPanel.tsx:49 (text)             |     – |     0 | medium   |
| D27 | Requesting zero newest rows returns every row                                              | apps/playground/src/app/EventsPanel.tsx:48 (newest)           |     – |     0 | low      |
| D28 | A large trace horizon can lock up the playground                                           | apps/playground/src/app/ReadBack.tsx:40 (ReadBack)            |     – |     0 | medium   |
| D29 | Future marks can hide a just-announced live mark                                           | apps/playground/src/app/EventsPanel.tsx:174 (EventsPanel)     |     – |     0 | low      |
| D30 | Some valid tags cannot be selected in the booker                                           | apps/playground/src/app/EventsPanel.tsx:130 (EventsPanel)     |     – |     0 | low      |
| D31 | The rest readout labels a stationary non-rest pose as moving                               | apps/playground/src/app/ReadBack.tsx:47 (ReadBack)            |     – |     0 | low      |
