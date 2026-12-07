# apps.playground.app.VoicePanel: saturation

Repeated blind reviews of the area `apps.playground.app.VoicePanel` (8 files, 968 lines) at the frozen commit
`5575e83b7b`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: D5 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.20. `skulkr scour report apps.playground.app.VoicePanel` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       13 |  13 |       13 |  13 |   0 |          – |      – |        – | $0.23 |    $0.02 |     1.7 |
|   2 | codex  |       12 |   3 |       16 |   8 |   8 |       18.0 |    2.0 |    11.1% | $0.26 |    $0.03 |     2.1 |
|   3 | codex  |       14 |   4 |       20 |   7 |   8 |       22.0 |    2.0 |     8.6% | $0.28 |    $0.04 |     2.2 |
|   4 | codex  |       12 |   2 |       22 |   9 |   3 |       32.1 |   10.1 |    15.0% | $0.29 |    $0.05 |     2.2 |
|   5 | codex  |       13 |   0 |       22 |   7 |   3 |       28.5 |    6.5 |     9.5% | $0.22 |    $0.06 |     2.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       22 |       28.8 |    6.8 |     9.5% |       – |
| all sources | Chao2     |         6 |       22 |        5.0 |    6.8 |     9.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                   | where                                                         | first | codex | severity |
|-----|------------------------------------------------------------------------------------------|---------------------------------------------------------------|------:|------:|----------|
| D1  | Converting a backward owner to a span preserves an invalid negative cue rate             | apps/playground/src/app/GroupPanel.tsx:151 (written)          |     1 |     5 | medium   |
| D2  | Groups under spans cannot edit their valid end anchors                                   | apps/playground/src/app/GroupPanel.tsx:113 (schemaOf)         |     1 |     4 | medium   |
| D3  | The owner picker cannot select or detach a group with an empty ID                        | apps/playground/src/app/OwnerField.tsx:7 (OwnerRow)           |     1 |     4 | low      |
| D4  | Reopening a finite loop after Repeat loses its pass count                                | apps/playground/src/app/VoicePanel.tsx:181 (written)          |     1 |     1 | medium   |
| D5  | Nested drafting records edits before the outer draft ends                                | apps/playground/src/app/edits.ts:49 (createEdits)             |     1 |     5 | low      |
| D6  | Fold state retains IDs from every composition opened                                     | apps/playground/src/app/useScore.ts:16 (useScore)             |     1 |     5 | low      |
| D7  | From current can disable any voice that uses a non-keys patch                            | apps/playground/src/app/VoicePanel.tsx:101 (SCHEMA)           |     1 |     2 | medium   |
| D8  | Repeat can make a working span member disappear                                          | apps/playground/src/app/VoicePanel.tsx:64 (SCHEMA)            |     1 |     3 | medium   |
| D9  | Start controls accept edits that a start anchor overrides                                | apps/playground/src/app/VoicePanel.tsx:58 (SCHEMA)            |     1 |     2 | medium   |
| D10 | A hit or mark at the end of a pass prevents the voice from cueing                        | apps/playground/src/app/MarksFields.tsx:65 (HitsDialog)       |     1 |     4 | medium   |
| D11 | The marks dialog misstates when a loop reaches a custom mark                             | apps/playground/src/app/MarksFields.tsx:195 (marksNodes)      |     1 |     3 | low      |
| D12 | Opening a link during a pending draft loses the visible edit from undo                   | apps/playground/src/app/useComposition.ts:43 (useComposition) |     1 |     3 | low      |
| D13 | The score preview creates an unnamed mix                                                 | apps/playground/src/app/useScore.ts:17 (useScore)             |     1 |     5 | low      |
| D14 | Sharing from the debug view drops the flag that opens the debug panel.                   | apps/playground/src/app/useComposition.ts:56 (useComposition) |     2 |     3 | low      |
| D15 | Adding a mark can immediately create a duplicate that the dialog discards.               | apps/playground/src/app/MarksFields.tsx:100 (MarksDialog)     |     2 |     4 | low      |
| D16 | The anchor menu offers start placements that disable a voice under a span.               | apps/playground/src/app/VoicePanel.tsx:128 (SCHEMA)           |     2 |     1 | medium   |
| D17 | The passes control rounds away supported partial passes.                                 | apps/playground/src/app/VoicePanel.tsx:182 (written)          |     3 |     2 | medium   |
| D18 | Editing passes silently turns off infinite repeat.                                       | apps/playground/src/app/VoicePanel.tsx:65 (SCHEMA)            |     3 |     1 | medium   |
| D19 | A nested span offers a ballast setting its parent cannot apply.                          | apps/playground/src/app/HintsFields.tsx:16 (hintsGroup)       |     3 |     1 | low      |
| D20 | A role named constructor can hide the weight control and prevent the voice from playing. | apps/playground/src/app/VoicePanel.tsx:166 (configOf)         |     3 |     1 | medium   |
| D21 | Converting an owner to a span can strand a motion child.                                 | apps/playground/src/app/GroupPanel.tsx:46 (KindRow)           |     4 |     1 | medium   |
| D22 | The passes control displays an active finite count while the voice repeats indefinitely. | apps/playground/src/app/VoicePanel.tsx:65 (SCHEMA)            |     4 |     1 | medium   |
