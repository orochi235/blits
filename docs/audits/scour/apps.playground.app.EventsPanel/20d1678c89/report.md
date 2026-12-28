# apps.playground.app.EventsPanel: saturation

Repeated blind reviews of the area `apps.playground.app.EventsPanel` (4 files, 937 lines) at the frozen commit
`20d1678c89`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.34. `skulkr ledger report apps.playground.app.EventsPanel` rewrites this file from the ledger.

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
|   5 | codex  |        4 |   4 |        9 |   5 |   1 |       13.0 |    4.0 |    25.3% | $0.40 |    $0.16 |     2.7 |
|   6 | codex  |        4 |   3 |       12 |   7 |   2 |       22.2 |   10.2 |    28.6% | $0.30 |    $0.15 |     2.0 |
|   7 | codex  |        4 |   3 |       15 |   9 |   3 |       26.6 |   11.6 |    31.2% | $0.31 |    $0.14 |     2.2 |
|   8 | codex  |        4 |   2 |       17 |   9 |   5 |       24.1 |    7.1 |    25.9% | $0.42 |    $0.15 |     3.1 |
|   9 | codex  |        5 |   0 |       17 |   6 |   6 |       19.7 |    2.7 |    13.7% | $0.40 |    $0.17 |     3.0 |
|  10 | codex  |        5 |   1 |       18 |   6 |   5 |       21.2 |    3.2 |    12.7% | $0.46 |    $0.19 |     3.6 |
|  11 | codex  |        4 |   2 |       20 |   7 |   6 |       23.7 |    3.7 |    13.6% | $0.35 |    $0.19 |     2.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |        19 |       35 |       11.0 |    5.7 |    11.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                 | where                                                              | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------|------:|------:|----------|
| D1  | An unreadable file produces an unhandled rejection                                                                                     | apps/playground/src/app/FileButtons.tsx:27 (FileButtons)           |     – |     0 | medium   |
| D2  | A slow first file open can overwrite a later successful open                                                                           | apps/playground/src/app/FileButtons.tsx:25 (FileButtons)           |     – |     0 | medium   |
| D3  | Default fold rules can be marked as changed based on JSON key order                                                                    | apps/playground/src/app/RulesPanel.tsx:33 (same)                   |     – |     0 | low      |
| D4  | Moving a blend into a group can reverse its stops                                                                                      | apps/playground/src/app/VoiceColumn.tsx:99 (VoiceColumn)           |     – |     0 | medium   |
| D5  | Opening a file can absorb the draft that was visible before it.                                                                        | apps/playground/src/app/VoiceColumn.tsx:78 (VoiceColumn)           |     – |     0 | medium   |
| D6  | A bounds field that disappears can overwrite the composition opened from a link.                                                       | apps/playground/src/app/RulesPanel.tsx:78 (RulesPanel)             |     – |     0 | medium   |
| D7  | Seeking to the end of a looping keys timeline lands on its first key.                                                                  | apps/playground/src/app/VoiceColumn.tsx:146 (VoiceColumn)          |     – |     0 | medium   |
| D8  | Resetting an already-default fold rule consumes an undo step.                                                                          | apps/playground/src/app/RulesPanel.tsx:113 (RulesPanel.back)       |     – |     0 | low      |
| D9  | A numeric rule with extra file metadata can lose its bounds editors.                                                                   | apps/playground/src/app/RulesPanel.tsx:86 (RulesPanel)             |     – |     0 | low      |
| D10 | A refused bound becomes the starting value for a relative edit                                                                         | apps/playground/src/app/RulesPanel.tsx:177 (RulesPanel, boundsRow) |     – |     0 | low      |
| D11 | The patch playhead offers scrubbing when the selected voice has no handle                                                              | apps/playground/src/app/VoiceColumn.tsx:147 (VoiceColumn)          |     – |     0 | low      |
| D12 | Enabling offset bounds hides the vector fold kind                                                                                      | apps/playground/src/app/RulesPanel.tsx:134 (RulesPanel.numberRow)  |     – |     0 | low      |
| D13 | Opening a file silently replaces invalid UTF-8 in composition text.                                                                    | apps/playground/src/app/FileButtons.tsx:31 (FileButtons)           |     – |     0 | low      |
| D14 | Changing the Events tag discards live changes to the score                                                                             | apps/playground/src/app/EventsPanel.tsx:131 (EventsPanel)          |     – |     0 | medium   |
| D15 | A valid patch event can crash the Events panel                                                                                         | apps/playground/src/app/EventsPanel.tsx:49 (text)                  |     – |     0 | medium   |
| D16 | Requesting zero newest rows returns every row                                                                                          | apps/playground/src/app/EventsPanel.tsx:48 (newest)                |     – |     0 | low      |
| D17 | A large trace horizon can lock up the playground                                                                                       | apps/playground/src/app/ReadBack.tsx:40 (ReadBack)                 |     – |     0 | medium   |
| D18 | Future marks can hide a just-announced live mark                                                                                       | apps/playground/src/app/EventsPanel.tsx:174 (EventsPanel)          |     – |     0 | low      |
| D19 | Some valid tags cannot be selected in the booker                                                                                       | apps/playground/src/app/EventsPanel.tsx:130 (EventsPanel)          |     – |     0 | low      |
| D20 | The rest readout labels a stationary non-rest pose as moving                                                                           | apps/playground/src/app/ReadBack.tsx:47 (ReadBack)                 |     – |     0 | low      |
| D21 | The booked table does not say which clock its "when" column is measured on, so the times are ambiguous                                 | apps/playground/src/app/EventsPanel.tsx:170 (BOOKED)               |     1 |     2 | low      |
| D22 | An imported empty tag cannot be selected for booking and draining                                                                      | apps/playground/src/app/EventsPanel.tsx:212 (EventsPanel)          |     1 |     4 | low      |
| D23 | A pending file read can replace a composition opened after it                                                                          | apps/playground/src/app/FileButtons.tsx:26 (FileButtons.open)      |     1 |     4 | medium   |
| D24 | The project-back slider offers times older than retained history                                                                       | apps/playground/src/app/ReadBack.tsx:40 (ReadBack)                 |     2 |     3 | low      |
| D25 | Pressing Space while the event lists' keyboard scroll stop has focus toggles playback                                                  | apps/playground/src/app/EventsPanel.tsx:152 (Table)                |     4 |     1 | low      |
| D26 | The follow-a-level weight preset silently mutes voices without a mouse level                                                           | apps/playground/src/app/WeightField.tsx:9 (WeightRow)              |     – |     0 | medium   |
| D27 | Unrelated release events split one spinner hold into multiple undo steps                                                               | apps/playground/src/app/drafting.ts:41 (settleOnEnd)               |     – |     0 | medium   |
| D28 | An active burst can leave another composition's draft unrecorded                                                                       | apps/playground/src/app/drafting.ts:28 (settleOnEnd)               |     – |     0 | low      |
| D29 | Switching a numeric weight to signal resets it to full weight                                                                          | apps/playground/src/app/WeightField.tsx:37 (WeightRow)             |     – |     0 | medium   |
| D30 | The fit menu marks a saved default pipeline as custom when its steps contain extra fields.                                             | apps/playground/src/app/FitSteps.tsx:37 (same)                     |     – |     0 | low      |
| D31 | Removing a fit cap input can restore the previous pipeline.                                                                            | apps/playground/src/app/FitSteps.tsx:99 (FitRow)                   |     – |     0 | medium   |
| D32 | Tearing down the numeric weight field can undo the switch to a signal.                                                                 | apps/playground/src/app/WeightField.tsx:58 (WeightRow)             |     – |     0 | medium   |
| D33 | A wheel step and a subsequent key press are grouped into the same undo burst.                                                          | apps/playground/src/app/drafting.ts:52 (settleOnEnd)               |     – |     0 | medium   |
| D34 | An interrupted pointer burst can merge with the next spinner gesture.                                                                  | apps/playground/src/app/drafting.ts:21 (settleOnEnd)               |     – |     0 | low      |
| D35 | A second key's spinner burst can remain pending after release.                                                                         | apps/playground/src/app/drafting.ts:59 (settleOnEnd)               |     – |     0 | low      |
| D36 | The number field cannot author weights that change the shape of a fade.                                                                | apps/playground/src/app/WeightField.tsx:55 (WeightRow)             |     – |     0 | medium   |
| D37 | Reloading the drafting module during development leaves its old window listeners active                                                | apps/playground/src/app/drafting.ts:28 (module initialization)     |     – |     0 | low      |
| D38 | The pulse weight preset computes periodic motion in a frame-sampled callback instead of using blits voices                             | apps/playground/src/app/WeightField.tsx:12 (PRESETS)               |     – |     0 | low      |
| D39 | Canceling a project-back slider drag leaves the preview selected                                                                       | apps/playground/src/app/ReadBack.tsx:70 (ReadBack)                 |     – |     0 | medium   |
| D40 | A slow keyboard repeat splits one held spinner press into multiple undo steps                                                          | apps/playground/src/app/drafting.ts:82 (settleOnEnd)               |     – |     0 | low      |
| D41 | Releasing a second pointer settles a spinner that is still held                                                                        | apps/playground/src/app/drafting.ts:97 (settleOnEnd)               |     – |     0 | low      |
| D42 | Window focus loss can join two separate spinner gestures into one undo step                                                            | apps/playground/src/app/drafting.ts:31 (keydown gesture tracking)  |     – |     0 | low      |
| D43 | The project-back slider offers a range it cannot display                                                                               | apps/playground/src/app/ReadBack.tsx:38 (ReadBack)                 |     – |     0 | low      |
| D44 | Event payloads with different collection contents look identical                                                                       | apps/playground/src/app/EventsPanel.tsx:88 (eventText)             |     – |     0 | low      |
| D45 | Unmounting mid-edit leaves a burst timer and window handlers active                                                                    | apps/playground/src/app/drafting.ts:78 (settleOnEnd)               |     – |     0 | low      |
| D46 | The booker demo keeps a second clock outside blits                                                                                     | apps/playground/src/app/EventsPanel.tsx:215 (EventsPanel)          |     – |     0 | medium   |
| D47 | The marks table makes same-named announcements on different scores indistinguishable                                                   | apps/playground/src/app/EventsPanel.tsx:248 (EventsPanel)          |     – |     0 | low      |
| D48 | Keyboard users can be unable to reach rows inside the event tables                                                                     | apps/playground/src/app/EventsPanel.tsx:125 (Table)                |     – |     0 | low      |
| D49 | A constant weight changes when switched back to number                                                                                 | apps/playground/src/app/WeightField.tsx:47 (WeightRow)             |     – |     0 | low      |
| D50 | An unrelated key splits a single held spinner into multiple undo steps                                                                 | apps/playground/src/app/drafting.ts:33 (keydown gesture tracking)  |     – |     0 | low      |
| D51 | A pending spinner burst timeout can fire while another control is mid-draft and record that control's unfinished draft as an undo step | apps/playground/src/app/drafting.ts:92 (settleOnEnd)               |     – |     0 | low      |
| D52 | Canceling a voice rate edit leaves a phantom undo step                                                                                 | apps/playground/src/app/drafting.ts:16 (useDraft)                  |     – |     0 | medium   |
| D53 | Live announcement changes the name an anchor is waiting for                                                                            | apps/playground/src/app/EventsPanel.tsx:231 (EventsPanel)          |     – |     0 | low      |
| D54 | Scrolling the wheel elsewhere while a spinner is held splits the one held edit into multiple undo steps                                | apps/playground/src/app/drafting.ts:55 (wheel listener)            |     – |     0 | low      |
| D55 | The booker tag field does not match tags made by pasting their padded text                                                             | apps/playground/src/app/EventsPanel.tsx:184 (EventsPanel)          |     – |     0 | low      |
| D56 | A narrow marks list can omit the next mark entirely                                                                                    | apps/playground/src/app/EventsPanel.tsx:68 (marksNear)             |     – |     0 | low      |
| D57 | The Marks table hides the distinction between an empty tag and no tags                                                                 | apps/playground/src/app/EventsPanel.tsx:292 (EventsPanel)          |     5 |     3 | low      |
| D58 | A boxed BigInt makes the entire sent payload unreadable                                                                                | apps/playground/src/app/EventsPanel.tsx:102 (eventText)            |     5 |     2 | low      |
| D59 | Switching an imported negative scalar weight to signal and back turns a silent voice on                                                | apps/playground/src/app/WeightField.tsx:24 (numberOf)              |     5 |     1 | low      |
| D60 | Releasing one burst listener disables a second listener that is still active                                                           | apps/playground/src/app/drafting.ts:180 (createBursts.listen)      |     5 |     2 | low      |
| D61 | Upcoming marks break the Events table's documented newest-first order                                                                  | apps/playground/src/app/EventsPanel.tsx:72 (marksNear)             |     6 |     2 | low      |
| D62 | The project-back slider can stop short of the oldest available frame                                                                   | apps/playground/src/app/ReadBack.tsx:74 (ReadBack)                 |     6 |     5 | medium   |
| D63 | A held spinner button's repeat can be recorded under a concurrently held key                                                           | apps/playground/src/app/drafting.ts:163 (createBursts)             |     6 |     2 | low      |
| D64 | A fractional book-ahead edit can pin the default and create a redundant undo step                                                      | apps/playground/src/app/EventsPanel.tsx:224 (EventsPanel)          |     7 |     3 | low      |
| D65 | Symbol-keyed event fields disappear from the sent log                                                                                  | apps/playground/src/app/EventsPanel.tsx:106 (eventText)            |     7 |     1 | low      |
| D66 | A wheel event can take over a still-held stepper button's undo burst                                                                   | apps/playground/src/app/drafting.ts:125 (createBursts)             |     7 |     2 | low      |
| D67 | Sending a structured error hides its diagnostic fields in the sent log                                                                 | apps/playground/src/app/EventsPanel.tsx:98 (eventValue)            |     8 |     3 | low      |
| D68 | An anchor waiting on an empty-named announcement cannot be released from the live Events panel                                         | apps/playground/src/app/EventsPanel.tsx:267 (EventsPanel)          |     8 |     1 | low      |
| D69 | An explicitly selected event tag is lost when filtering is toggled off and on                                                          | apps/playground/src/app/EventsPanel.tsx:219 (EventsPanel)          |    10 |     1 | medium   |
| D70 | A sent object with a data field named valueOf can lose its entire payload in the sent log                                              | apps/playground/src/app/EventsPanel.tsx:86 (isOpaque)              |    11 |     1 | low      |
| D71 | Keyboard focus stays on the old slot after moving a fit step instead of following the moved step                                       | apps/playground/src/app/FitSteps.tsx:82 (FitRow)                   |    11 |     1 | low      |
| D72 | Resuming within one frame of the end jumps to the beginning                                                                            | apps/playground/src/app/usePlayback.ts:44 (play)                   |     – |     0 | medium   |
| D73 | The global Space shortcut cancels focused buttons                                                                                      | apps/playground/src/app/usePlayback.ts:60 (key)                    |     – |     0 | medium   |
| D74 | Playback keeps syncing an unfocused playground                                                                                         | apps/playground/src/app/usePlayback.ts:23 (usePlayback)            |     – |     0 | medium   |
| D75 | An external seek to the endpoint suppresses looping for only one frame                                                                 | apps/playground/src/app/usePlayback.ts:27 (usePlayback)            |     – |     0 | medium   |
| D76 | Finishing non-looping playback can erase live edits                                                                                    | apps/playground/src/app/usePlayback.ts:29 (usePlayback)            |     – |     0 | medium   |
| D77 | Modulo-based score looping loses elapsed time across multiple laps                                                                     | apps/playground/src/app/usePlayback.ts:34 (usePlayback)            |     – |     0 | medium   |
| D78 | Playground playback stops on blur without settling its mixes                                                                           | apps/playground/src/app/usePlayback.ts:53 (usePlayback)            |     – |     0 | medium   |
| D79 | Normal Pause leaves the transport rate running                                                                                         | apps/playground/src/app/usePlayback.ts:25 (usePlayback)            |     – |     0 | medium   |
