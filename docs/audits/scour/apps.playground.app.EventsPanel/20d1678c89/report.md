# apps.playground.app.EventsPanel: saturation

Repeated blind reviews of the area `apps.playground.app.EventsPanel` (7 files, 937 lines) at the frozen commit
`20d1678c89`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.97). The next defect should cost about $0.28. `skulkr scour report apps.playground.app.EventsPanel` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   3 |        3 |   3 |   0 |          – |      – |        – | $0.23 |    $0.08 |     1.2 |
|   2 | codex  |        3 |   1 |        4 |   2 |   2 |        4.5 |    0.5 |    11.1% | $0.27 |    $0.13 |     1.7 |
|   3 | codex  |        3 |   0 |        4 |   1 |   1 |        4.0 |    0.0 |     5.6% | $0.27 |    $0.19 |     1.7 |
|   4 | codex  |        5 |   1 |        5 |   1 |   1 |        5.0 |    0.0 |     4.3% | $0.29 |    $0.21 |     1.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         7 |       10 |       13.4 |    3.4 |    15.6% |       – |
| all sources | Chao2     |         7 |       10 |        4.0 |    3.4 |    15.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                 | where                                                              | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------|------:|------:|----------|
| D1  | An unreadable file produces an unhandled rejection                                                     | apps/playground/src/app/FileButtons.tsx:27 (FileButtons)           |     – |     0 | medium   |
| D2  | A slow first file open can overwrite a later successful open                                           | apps/playground/src/app/FileButtons.tsx:25 (FileButtons)           |     – |     0 | medium   |
| D3  | Default fold rules can be marked as changed based on JSON key order                                    | apps/playground/src/app/RulesPanel.tsx:33 (same)                   |     – |     0 | low      |
| D4  | Moving a blend into a group can reverse its stops                                                      | apps/playground/src/app/VoiceColumn.tsx:99 (VoiceColumn)           |     – |     0 | medium   |
| D5  | Opening a file can absorb the draft that was visible before it.                                        | apps/playground/src/app/VoiceColumn.tsx:78 (VoiceColumn)           |     – |     0 | medium   |
| D6  | A bounds field that disappears can overwrite the composition opened from a link.                       | apps/playground/src/app/RulesPanel.tsx:78 (RulesPanel)             |     – |     0 | medium   |
| D7  | Seeking to the end of a looping keys timeline lands on its first key.                                  | apps/playground/src/app/VoiceColumn.tsx:146 (VoiceColumn)          |     – |     0 | medium   |
| D8  | Resetting an already-default fold rule consumes an undo step.                                          | apps/playground/src/app/RulesPanel.tsx:113 (RulesPanel.back)       |     – |     0 | low      |
| D9  | A numeric rule with extra file metadata can lose its bounds editors.                                   | apps/playground/src/app/RulesPanel.tsx:86 (RulesPanel)             |     – |     0 | low      |
| D10 | A refused bound becomes the starting value for a relative edit                                         | apps/playground/src/app/RulesPanel.tsx:177 (RulesPanel, boundsRow) |     – |     0 | low      |
| D11 | The patch playhead offers scrubbing when the selected voice has no handle                              | apps/playground/src/app/VoiceColumn.tsx:147 (VoiceColumn)          |     – |     0 | low      |
| D12 | Enabling offset bounds hides the vector fold kind                                                      | apps/playground/src/app/RulesPanel.tsx:134 (RulesPanel.numberRow)  |     – |     0 | low      |
| D13 | Opening a file silently replaces invalid UTF-8 in composition text.                                    | apps/playground/src/app/FileButtons.tsx:31 (FileButtons)           |     – |     0 | low      |
| D14 | Changing the Events tag discards live changes to the score                                             | apps/playground/src/app/EventsPanel.tsx:131 (EventsPanel)          |     – |     0 | medium   |
| D15 | A valid patch event can crash the Events panel                                                         | apps/playground/src/app/EventsPanel.tsx:49 (text)                  |     – |     0 | medium   |
| D16 | Requesting zero newest rows returns every row                                                          | apps/playground/src/app/EventsPanel.tsx:48 (newest)                |     – |     0 | low      |
| D17 | A large trace horizon can lock up the playground                                                       | apps/playground/src/app/ReadBack.tsx:40 (ReadBack)                 |     – |     0 | medium   |
| D18 | Future marks can hide a just-announced live mark                                                       | apps/playground/src/app/EventsPanel.tsx:174 (EventsPanel)          |     – |     0 | low      |
| D19 | Some valid tags cannot be selected in the booker                                                       | apps/playground/src/app/EventsPanel.tsx:130 (EventsPanel)          |     – |     0 | low      |
| D20 | The rest readout labels a stationary non-rest pose as moving                                           | apps/playground/src/app/ReadBack.tsx:47 (ReadBack)                 |     – |     0 | low      |
| D21 | The booked table does not say which clock its "when" column is measured on, so the times are ambiguous | apps/playground/src/app/EventsPanel.tsx:170 (BOOKED)               |     1 |     2 | low      |
| D22 | An imported empty tag cannot be selected for booking and draining                                      | apps/playground/src/app/EventsPanel.tsx:212 (EventsPanel)          |     1 |     4 | low      |
| D23 | A pending file read can replace a composition opened after it                                          | apps/playground/src/app/FileButtons.tsx:26 (FileButtons.open)      |     1 |     4 | medium   |
| D24 | The project-back slider offers times older than retained history                                       | apps/playground/src/app/ReadBack.tsx:40 (ReadBack)                 |     2 |     3 | low      |
| D25 | Pressing Space while the event lists' keyboard scroll stop has focus toggles playback                  | apps/playground/src/app/EventsPanel.tsx:152 (Table)                |     4 |     1 | low      |
