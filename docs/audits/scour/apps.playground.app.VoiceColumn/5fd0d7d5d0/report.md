# apps.playground.app.VoiceColumn: saturation

Repeated blind reviews of the area `apps.playground.app.VoiceColumn` (3 files, 461 lines) at the frozen commit
`5fd0d7d5d0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.95). The next defect should cost about $0.39. `skulkr scour report apps.playground.app.VoiceColumn` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   3 |        3 |   3 |   0 |          – |      – |        – | $0.30 |    $0.10 |     2.4 |
|   2 | codex  |        3 |   1 |        4 |   2 |   2 |        4.5 |    0.5 |    11.1% | $0.23 |    $0.13 |     1.8 |
|   3 | codex  |        4 |   1 |        5 |   2 |   1 |        5.3 |    0.3 |    13.3% | $0.23 |    $0.15 |     1.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         8 |        5 |        5.4 |    0.4 |    17.5% |       – |
| all sources | Chao2     |         8 |        5 |        3.0 |    0.4 |    17.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                           | where                                                              | first | codex | severity |
|-----|----------------------------------------------------------------------------------|--------------------------------------------------------------------|------:|------:|----------|
| D1  | An unreadable file produces an unhandled rejection                               | apps/playground/src/app/FileButtons.tsx:27 (FileButtons)           |     – |     0 | medium   |
| D2  | A slow first file open can overwrite a later successful open                     | apps/playground/src/app/FileButtons.tsx:25 (FileButtons)           |     1 |     3 | medium   |
| D3  | Default fold rules can be marked as changed based on JSON key order              | apps/playground/src/app/RulesPanel.tsx:33 (same)                   |     – |     0 | low      |
| D4  | Moving a blend into a group can reverse its stops                                | apps/playground/src/app/VoiceColumn.tsx:99 (VoiceColumn)           |     – |     0 | medium   |
| D5  | Opening a file can absorb the draft that was visible before it.                  | apps/playground/src/app/VoiceColumn.tsx:78 (VoiceColumn)           |     – |     0 | medium   |
| D6  | A bounds field that disappears can overwrite the composition opened from a link. | apps/playground/src/app/RulesPanel.tsx:78 (RulesPanel)             |     – |     0 | medium   |
| D7  | Seeking to the end of a looping keys timeline lands on its first key.            | apps/playground/src/app/VoiceColumn.tsx:146 (VoiceColumn)          |     – |     0 | medium   |
| D8  | Resetting an already-default fold rule consumes an undo step.                    | apps/playground/src/app/RulesPanel.tsx:113 (RulesPanel.back)       |     – |     0 | low      |
| D9  | A numeric rule with extra file metadata can lose its bounds editors.             | apps/playground/src/app/RulesPanel.tsx:86 (RulesPanel)             |     – |     0 | low      |
| D10 | A refused bound becomes the starting value for a relative edit                   | apps/playground/src/app/RulesPanel.tsx:177 (RulesPanel, boundsRow) |     1 |     2 | low      |
| D11 | The patch playhead offers scrubbing when the selected voice has no handle        | apps/playground/src/app/VoiceColumn.tsx:147 (VoiceColumn)          |     1 |     3 | low      |
| D12 | Enabling offset bounds hides the vector fold kind                                | apps/playground/src/app/RulesPanel.tsx:134 (RulesPanel.numberRow)  |     2 |     1 | low      |
| D13 | Opening a file silently replaces invalid UTF-8 in composition text.              | apps/playground/src/app/FileButtons.tsx:31 (FileButtons)           |     3 |     1 | low      |
