# apps.playground.app.PatchPanel: saturation

Repeated blind reviews of the area `apps.playground.app.PatchPanel` (6 files, 762 lines) at the frozen commit
`5575e83b7b`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: D3 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.51. `skulkr scour report apps.playground.app.PatchPanel` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       12 |  12 |       12 |  12 |   0 |          – |      – |        – | $0.31 |    $0.03 |     2.7 |
|   2 | codex  |       11 |   2 |       14 |   4 |  10 |       14.4 |    0.4 |     2.8% | $0.29 |    $0.04 |     2.2 |
|   3 | codex  |       13 |   5 |       19 |   5 |   9 |       19.9 |    0.9 |     4.7% | $0.36 |    $0.05 |     2.9 |
|   4 | codex  |       10 |   2 |       21 |   7 |   4 |       25.6 |    4.6 |    10.3% | $0.28 |    $0.06 |     2.2 |
|   5 | codex  |       11 |   0 |       21 |   4 |   4 |       22.6 |    1.6 |     4.4% | $0.34 |    $0.08 |     2.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       21 |       22.7 |    1.7 |     4.7% |       – |
| all sources | Chao2     |         6 |       21 |        5.0 |    1.7 |     4.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                               | where                                                      | first | codex | severity |
|-----|--------------------------------------------------------------------------------------|------------------------------------------------------------|------:|------:|----------|
| D1  | Selecting linear on a multi-channel key leaves the old curve playing                 | apps/playground/src/app/KeyEditor.tsx:40 (KeyEditor)       |     1 |     3 | medium   |
| D2  | A voice frozen after its last pass shows the playhead at the first key.              | apps/playground/src/app/PatchPanel.tsx:59 (phaseOf)        |     1 |     3 | medium   |
| D3  | Another channel can silently overwrite a key's curve change.                         | apps/playground/src/app/PatchPanel.tsx:263 (PatchPanel)    |     1 |     5 | medium   |
| D4  | The key editor displays step easing as linear.                                       | apps/playground/src/app/KeyEditor.tsx:40 (KeyEditor)       |     1 |     3 | medium   |
| D5  | Scrub gestures on the timeline ruler have no effect.                                 | apps/playground/src/app/PatchPanel.tsx:261 (PatchPanel)    |     1 |     5 | medium   |
| D6  | Graph mode is unreachable in the keys timeline.                                      | apps/playground/src/app/PatchPanel.tsx:260 (PatchPanel)    |     1 |     3 | medium   |
| D7  | Selecting linear on a tween restores its default eased curve.                        | apps/playground/src/app/PatchPanel.tsx:308 (PatchPanel)    |     1 |     3 | medium   |
| D8  | Choosing a named curve can make a saved composition fail to reopen.                  | apps/playground/src/app/EaseField.tsx:89 (EaseField)       |     1 |     4 | high     |
| D9  | Moving a key can delete its authored step easing.                                    | apps/playground/src/app/PatchPanel.tsx:263 (PatchPanel)    |     1 |     4 | medium   |
| D10 | The wave controls reject negative cycle counts that playback supports.               | apps/playground/src/app/WaveFields.tsx:25 (waveNodes)      |     1 |     3 | low      |
| D11 | Setting a channel to linear can make it inherit subsequent patch ease edits.         | apps/playground/src/app/ChannelTiming.tsx:27 (channelEase) |     1 |     5 | medium   |
| D12 | Deleting a channel's last key removes the lane needed to add it back.                | apps/playground/src/app/PatchPanel.tsx:251 (PatchPanel)    |     1 |     4 | medium   |
| D13 | The timeline jumps to the last key when a fractional loop finishes.                  | apps/playground/src/app/PatchPanel.tsx:59 (phaseOf)        |     2 |     3 | medium   |
| D14 | The key's curve picker displays an inherited curve as linear.                        | apps/playground/src/app/KeyEditor.tsx:40 (KeyEditor)       |     2 |     2 | medium   |
| D15 | Choosing linear in the key editor makes the key inherit the patch curve.             | apps/playground/src/app/KeyEditor.tsx:39 (KeyEditor)       |     3 |     2 | medium   |
| D16 | The default tween is displayed as linear even though playback uses CSS ease.         | apps/playground/src/app/PatchPanel.tsx:308 (PatchPanel)    |     3 |     2 | medium   |
| D17 | Before a reverse one-shot starts, the playhead appears at the first key.             | apps/playground/src/app/PatchPanel.tsx:62 (phaseOf)        |     3 |     2 | medium   |
| D18 | The keys playhead keeps advancing while the voice is frozen at its final pose.       | apps/playground/src/app/PatchPanel.tsx:195 (PatchPanel)    |     3 |     1 | medium   |
| D19 | Live reversal can leave the finished playhead at the wrong end of the keys timeline. | apps/playground/src/app/PatchPanel.tsx:195 (PatchPanel)    |     3 |     1 | medium   |
| D20 | Editing a key value can remove an explicit linear override.                          | apps/playground/src/app/PatchPanel.tsx:264 (PatchPanel)    |     4 |     1 | medium   |
| D21 | The period field cannot author an aperiodic function patch.                          | apps/playground/src/app/PatchPanel.tsx:124 (schemaOf)      |     4 |     1 | medium   |
