# apps.playground.app.RulesPanel: saturation

Repeated blind reviews of the area `apps.playground.app.RulesPanel` (5 files, 571 lines) at the frozen commit
`f19819e02a`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.97). The next defect should cost about $0.27. `skulkr scour report apps.playground.app.RulesPanel` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.29 |    $0.07 |     2.0 |
|   2 | codex  |        3 |   0 |        4 |   1 |   3 |        4.1 |    0.1 |     2.0% | $0.26 |    $0.14 |     1.7 |
|   3 | codex  |        3 |   1 |        5 |   1 |   3 |        5.1 |    0.1 |     2.5% | $0.30 |    $0.17 |     2.0 |
|   4 | codex  |        3 |   1 |        6 |   2 |   2 |        6.8 |    0.8 |     9.2% | $0.23 |    $0.18 |     1.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         9 |        8 |       10.0 |    2.0 |    14.3% |       – |
| all sources | Chao2     |         9 |        8 |        4.0 |    2.0 |    14.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                     | where                                                              | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------|--------------------------------------------------------------------|------:|------:|----------|
| D1  | The header clips the length field on narrow screens.                                       | apps/playground/src/app/Rows.module.css:38 (.bar)                  |     – |     0 | medium   |
| D2  | Reloading a stock preset clears the preset menu selection.                                 | apps/playground/src/app/Header.tsx:34 (Header)                     |     – |     0 | low      |
| D3  | An unreadable file produces an unhandled rejection                                         | apps/playground/src/app/FileButtons.tsx:27 (FileButtons)           |     – |     0 | medium   |
| D4  | A slow first file open can overwrite a later successful open                               | apps/playground/src/app/FileButtons.tsx:25 (FileButtons)           |     – |     0 | medium   |
| D5  | Default fold rules can be marked as changed based on JSON key order                        | apps/playground/src/app/RulesPanel.tsx:33 (same)                   |     – |     0 | low      |
| D6  | Moving a blend into a group can reverse its stops                                          | apps/playground/src/app/VoiceColumn.tsx:99 (VoiceColumn)           |     – |     0 | medium   |
| D7  | Opening a file can absorb the draft that was visible before it.                            | apps/playground/src/app/VoiceColumn.tsx:78 (VoiceColumn)           |     – |     0 | medium   |
| D8  | A bounds field that disappears can overwrite the composition opened from a link.           | apps/playground/src/app/RulesPanel.tsx:78 (RulesPanel)             |     – |     0 | medium   |
| D9  | Seeking to the end of a looping keys timeline lands on its first key.                      | apps/playground/src/app/VoiceColumn.tsx:146 (VoiceColumn)          |     – |     0 | medium   |
| D10 | Resetting an already-default fold rule consumes an undo step.                              | apps/playground/src/app/RulesPanel.tsx:113 (RulesPanel.back)       |     – |     0 | low      |
| D11 | A numeric rule with extra file metadata can lose its bounds editors.                       | apps/playground/src/app/RulesPanel.tsx:86 (RulesPanel)             |     – |     0 | low      |
| D12 | A refused bound becomes the starting value for a relative edit                             | apps/playground/src/app/RulesPanel.tsx:177 (RulesPanel, boundsRow) |     – |     0 | low      |
| D13 | The patch playhead offers scrubbing when the selected voice has no handle                  | apps/playground/src/app/VoiceColumn.tsx:147 (VoiceColumn)          |     – |     0 | low      |
| D14 | Enabling offset bounds hides the vector fold kind                                          | apps/playground/src/app/RulesPanel.tsx:134 (RulesPanel.numberRow)  |     – |     0 | low      |
| D15 | Opening a file silently replaces invalid UTF-8 in composition text.                        | apps/playground/src/app/FileButtons.tsx:31 (FileButtons)           |     – |     0 | low      |
| D16 | A successful preset or shared-link open can leave an old file error on screen              | apps/playground/src/app/FileButtons.tsx:32 (FileButtons)           |     1 |     4 | low      |
| D17 | The fold rule row hides the norm power as soon as bounds are enabled                       | apps/playground/src/app/RulesPanel.tsx:134 (numberRow)             |     1 |     3 | low      |
| D18 | The file buttons overflow the Voice toolbar at supported sidebar widths                    | apps/playground/src/app/VoiceColumn.tsx:65 (VoiceColumn)           |     1 |     2 | low      |
| D19 | Opening a different file with the same voice ID carries over the old key selection         | apps/playground/src/app/VoiceColumn.tsx:143 (VoiceColumn)          |     1 |     2 | low      |
| D20 | A file read failure is never shown if the user switches tabs while the read is in progress | apps/playground/src/app/FileButtons.tsx:32 (FileButtons)           |     3 |     1 | low      |
| D21 | A long filename in a file error widens the Voice tab                                       | apps/playground/src/app/FileButtons.tsx:66 (FileButtons)           |     4 |     1 | low      |
