# apps.playground.app.drafting: saturation

Repeated blind reviews of the area `apps.playground.app.drafting` (9 files, 964 lines) at the frozen commit
`28c6e86d43`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: D40 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.17. `skulkr scour report apps.playground.app.drafting` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        9 |   7 |        9 |   9 |   0 |          – |      – |        – | $0.40 |    $0.04 |     2.9 |
|   2 | codex  |        7 |   2 |       12 |   8 |   4 |       16.0 |    4.0 |    25.0% | $0.28 |    $0.06 |     2.2 |
|   3 | codex  |        9 |   3 |       15 |   9 |   2 |       28.5 |   13.5 |    29.5% | $0.34 |    $0.07 |     2.7 |
|   4 | codex  |        3 |   3 |       18 |  12 |   2 |       45.0 |   27.0 |    38.6% | $0.26 |    $0.07 |     1.6 |
|   5 | codex  |        2 |   2 |       20 |  14 |   2 |       59.2 |   39.2 |    43.6% | $0.29 |    $0.08 |     2.0 |
|   6 | codex  |        2 |   2 |       22 |  16 |   2 |       75.3 |   53.3 |    47.6% | $0.35 |    $0.09 |     2.2 |
|   7 | codex  |        5 |   4 |       26 |  19 |   3 |       77.6 |   51.6 |    48.8% | $0.35 |    $0.09 |     1.9 |
|   8 | codex  |        8 |   5 |       31 |  21 |   6 |       63.2 |   32.2 |    43.1% | $0.35 |    $0.08 |     2.0 |
|   9 | codex  |        5 |   1 |       32 |  20 |   6 |       61.6 |   29.6 |    37.2% | $0.26 |    $0.09 |     1.5 |
|  10 | codex  |        5 |   2 |       34 |  20 |   8 |       56.5 |   22.5 |    33.4% | $0.39 |    $0.10 |     2.2 |
|  11 | codex  |        3 |   1 |       35 |  21 |   6 |       68.4 |   33.4 |    34.2% | $0.33 |    $0.10 |     1.9 |
|  12 | codex  |        7 |   3 |       38 |  24 |   5 |       90.8 |   52.8 |    35.6% | $0.32 |    $0.10 |     2.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         9 |       23 |       56.3 |   33.3 |    35.7% |       – |
| all sources | Chao2     |        17 |       47 |       12.0 |   39.8 |    24.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                 | where                                                             | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------|------:|------:|----------|
| D1  | An unreadable file produces an unhandled rejection                                                                                     | apps/playground/src/app/FileButtons.tsx:27 (FileButtons)          |     1 |     3 | medium   |
| D2  | A slow first file open can overwrite a later successful open                                                                           | apps/playground/src/app/FileButtons.tsx:25 (FileButtons)          |     1 |     3 | low      |
| D3  | Default fold rules can be marked as changed based on JSON key order                                                                    | apps/playground/src/app/RulesPanel.tsx:33 (same)                  |     – |     0 | low      |
| D4  | Moving a blend into a group can reverse its stops                                                                                      | apps/playground/src/app/VoiceColumn.tsx:99 (VoiceColumn)          |     – |     0 | medium   |
| D5  | The follow-a-level weight preset silently mutes voices without a mouse level                                                           | apps/playground/src/app/WeightField.tsx:9 (WeightRow)             |     – |     0 | medium   |
| D6  | Unrelated release events split one spinner hold into multiple undo steps                                                               | apps/playground/src/app/drafting.ts:41 (settleOnEnd)              |     – |     0 | medium   |
| D7  | An active burst can leave another composition's draft unrecorded                                                                       | apps/playground/src/app/drafting.ts:28 (settleOnEnd)              |     – |     0 | low      |
| D8  | Switching a numeric weight to signal resets it to full weight                                                                          | apps/playground/src/app/WeightField.tsx:37 (WeightRow)            |     2 |     1 | medium   |
| D9  | The fit menu marks a saved default pipeline as custom when its steps contain extra fields.                                             | apps/playground/src/app/FitSteps.tsx:37 (same)                    |     – |     0 | low      |
| D10 | Nested drafting records edits before the outer draft ends                                                                              | apps/playground/src/app/edits.ts:49 (createEdits)                 |     – |     0 | low      |
| D11 | Opening a link during a pending draft loses the visible edit from undo                                                                 | apps/playground/src/app/useComposition.ts:43 (useComposition)     |     – |     0 | low      |
| D12 | Sharing from the debug view drops the flag that opens the debug panel.                                                                 | apps/playground/src/app/useComposition.ts:56 (useComposition)     |     – |     0 | low      |
| D13 | Opening a file can absorb the draft that was visible before it.                                                                        | apps/playground/src/app/VoiceColumn.tsx:78 (VoiceColumn)          |     1 |     3 | medium   |
| D14 | A bounds field that disappears can overwrite the composition opened from a link.                                                       | apps/playground/src/app/RulesPanel.tsx:78 (RulesPanel)            |     1 |     1 | medium   |
| D15 | Removing a fit cap input can restore the previous pipeline.                                                                            | apps/playground/src/app/FitSteps.tsx:99 (FitRow)                  |     1 |     2 | medium   |
| D16 | Tearing down the numeric weight field can undo the switch to a signal.                                                                 | apps/playground/src/app/WeightField.tsx:58 (WeightRow)            |     1 |     1 | medium   |
| D17 | Seeking to the end of a looping keys timeline lands on its first key.                                                                  | apps/playground/src/app/VoiceColumn.tsx:146 (VoiceColumn)         |     1 |     1 | medium   |
| D18 | A wheel step and a subsequent key press are grouped into the same undo burst.                                                          | apps/playground/src/app/drafting.ts:52 (settleOnEnd)              |     1 |     1 | medium   |
| D19 | Clearing the history leaves a draft undoable.                                                                                          | apps/playground/src/app/edits.ts:82 (createEdits)                 |     1 |     3 | medium   |
| D20 | Resetting an already-default fold rule consumes an undo step.                                                                          | apps/playground/src/app/RulesPanel.tsx:113 (RulesPanel.back)      |     2 |     1 | low      |
| D21 | An interrupted pointer burst can merge with the next spinner gesture.                                                                  | apps/playground/src/app/drafting.ts:21 (settleOnEnd)              |     2 |     2 | low      |
| D22 | A second key's spinner burst can remain pending after release.                                                                         | apps/playground/src/app/drafting.ts:59 (settleOnEnd)              |     3 |     1 | low      |
| D23 | The number field cannot author weights that change the shape of a fade.                                                                | apps/playground/src/app/WeightField.tsx:55 (WeightRow)            |     3 |     1 | medium   |
| D24 | A numeric rule with extra file metadata can lose its bounds editors.                                                                   | apps/playground/src/app/RulesPanel.tsx:86 (RulesPanel)            |     3 |     1 | low      |
| D25 | Changing the Events tag discards live changes to the score                                                                             | apps/playground/src/app/EventsPanel.tsx:131 (EventsPanel)         |     – |     0 | medium   |
| D26 | A valid patch event can crash the Events panel                                                                                         | apps/playground/src/app/EventsPanel.tsx:49 (text)                 |     – |     0 | medium   |
| D27 | Requesting zero newest rows returns every row                                                                                          | apps/playground/src/app/EventsPanel.tsx:48 (newest)               |     – |     0 | low      |
| D28 | A large trace horizon can lock up the playground                                                                                       | apps/playground/src/app/ReadBack.tsx:40 (ReadBack)                |     – |     0 | medium   |
| D29 | Future marks can hide a just-announced live mark                                                                                       | apps/playground/src/app/EventsPanel.tsx:174 (EventsPanel)         |     – |     0 | low      |
| D30 | Some valid tags cannot be selected in the booker                                                                                       | apps/playground/src/app/EventsPanel.tsx:130 (EventsPanel)         |     – |     0 | low      |
| D31 | The rest readout labels a stationary non-rest pose as moving                                                                           | apps/playground/src/app/ReadBack.tsx:47 (ReadBack)                |     – |     0 | low      |
| D32 | Reloading the drafting module during development leaves its old window listeners active                                                | apps/playground/src/app/drafting.ts:28 (module initialization)    |     4 |     2 | low      |
| D33 | The pulse weight preset computes periodic motion in a frame-sampled callback instead of using blits voices                             | apps/playground/src/app/WeightField.tsx:12 (PRESETS)              |     4 |     2 | low      |
| D34 | Canceling a project-back slider drag leaves the preview selected                                                                       | apps/playground/src/app/ReadBack.tsx:70 (ReadBack)                |     4 |     3 | medium   |
| D35 | A slow keyboard repeat splits one held spinner press into multiple undo steps                                                          | apps/playground/src/app/drafting.ts:82 (settleOnEnd)              |     5 |     2 | low      |
| D36 | Releasing a second pointer settles a spinner that is still held                                                                        | apps/playground/src/app/drafting.ts:97 (settleOnEnd)              |     5 |     4 | low      |
| D37 | Returning the book-ahead field to its starting value can discard redo                                                                  | apps/playground/src/app/edits.ts:33 (createEdits.set)             |     6 |     1 | medium   |
| D38 | Window focus loss can join two separate spinner gestures into one undo step                                                            | apps/playground/src/app/drafting.ts:31 (keydown gesture tracking) |     6 |     1 | low      |
| D39 | The project-back slider offers a range it cannot display                                                                               | apps/playground/src/app/ReadBack.tsx:38 (ReadBack)                |     7 |     4 | low      |
| D40 | Event payloads with different collection contents look identical                                                                       | apps/playground/src/app/EventsPanel.tsx:88 (eventText)            |     7 |     5 | low      |
| D41 | Returning a draft to its original value can leave Undo enabled                                                                         | apps/playground/src/app/edits.ts:29 (set)                         |     7 |     3 | low      |
| D42 | Unmounting mid-edit leaves a burst timer and window handlers active                                                                    | apps/playground/src/app/drafting.ts:78 (settleOnEnd)              |     7 |     1 | low      |
| D43 | The booker demo keeps a second clock outside blits                                                                                     | apps/playground/src/app/EventsPanel.tsx:215 (EventsPanel)         |     8 |     1 | medium   |
| D44 | The marks table makes same-named announcements on different scores indistinguishable                                                   | apps/playground/src/app/EventsPanel.tsx:248 (EventsPanel)         |     8 |     1 | low      |
| D45 | Keyboard users can be unable to reach rows inside the event tables                                                                     | apps/playground/src/app/EventsPanel.tsx:125 (Table)               |     8 |     1 | low      |
| D46 | A constant weight changes when switched back to number                                                                                 | apps/playground/src/app/WeightField.tsx:47 (WeightRow)            |     8 |     1 | low      |
| D47 | An unrelated key splits a single held spinner into multiple undo steps                                                                 | apps/playground/src/app/drafting.ts:33 (keydown gesture tracking) |     8 |     1 | low      |
| D48 | A pending spinner burst timeout can fire while another control is mid-draft and record that control's unfinished draft as an undo step | apps/playground/src/app/drafting.ts:92 (settleOnEnd)              |     9 |     1 | low      |
| D49 | Canceling a voice rate edit leaves a phantom undo step                                                                                 | apps/playground/src/app/drafting.ts:16 (useDraft)                 |    10 |     1 | medium   |
| D50 | Live announcement changes the name an anchor is waiting for                                                                            | apps/playground/src/app/EventsPanel.tsx:231 (EventsPanel)         |    10 |     1 | low      |
| D51 | Scrolling the wheel elsewhere while a spinner is held splits the one held edit into multiple undo steps                                | apps/playground/src/app/drafting.ts:55 (wheel listener)           |    11 |     1 | low      |
| D52 | The booker tag field does not match tags made by pasting their padded text                                                             | apps/playground/src/app/EventsPanel.tsx:184 (EventsPanel)         |    12 |     1 | low      |
| D53 | A narrow marks list can omit the next mark entirely                                                                                    | apps/playground/src/app/EventsPanel.tsx:68 (marksNear)            |    12 |     1 | low      |
| D54 | Undo and redo can carry score folds into a different composition                                                                       | apps/playground/src/app/useComposition.ts:64 (useComposition)     |    12 |     1 | low      |
