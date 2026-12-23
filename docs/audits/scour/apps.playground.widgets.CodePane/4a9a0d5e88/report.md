# apps.playground.widgets.CodePane: saturation

Repeated blind reviews of the area `apps.playground.widgets.CodePane` (4 files, 210 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: D11 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.11. `skulkr scour report apps.playground.widgets.CodePane` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.06 |    $0.01 |     0.8 |
|   2 | codex  |        6 |   2 |        7 |   3 |   4 |        7.6 |    0.6 |     7.4% | $0.08 |    $0.02 |     1.1 |
|   3 | codex  |        6 |   2 |        9 |   3 |   4 |        9.8 |    0.8 |     7.6% | $0.11 |    $0.03 |     0.9 |
|   4 | codex  |        5 |   0 |        9 |   1 |   5 |        9.1 |    0.1 |     1.0% | $0.09 |    $0.04 |     1.0 |
|   5 | codex  |        4 |   0 |        9 |   1 |   4 |        9.1 |    0.1 |     1.3% | $0.08 |    $0.05 |     0.9 |
|   6 | codex  |        4 |   4 |       13 |   5 |   4 |       15.6 |    2.6 |    12.6% | $0.13 |    $0.04 |     0.7 |
|   7 | codex  |        3 |   1 |       14 |   4 |   6 |       15.1 |    1.1 |     8.1% | $0.13 |    $0.05 |     0.7 |
|   8 | codex  |        3 |   1 |       15 |   5 |   4 |       17.7 |    2.7 |    11.3% | $0.12 |    $0.05 |     0.6 |
|   9 | codex  |        4 |   1 |       16 |   5 |   5 |       18.2 |    2.2 |    10.0% | $0.14 |    $0.06 |     0.8 |
|  10 | codex  |        2 |   1 |       17 |   6 |   5 |       20.2 |    3.2 |    12.1% | $0.14 |    $0.06 |     0.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        8 |       12.0 |    4.0 |    28.4% |       – |
| all sources | Chao2     |        10 |       17 |       10.0 |    3.2 |    12.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                | where                                                                         | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Tab indentation can replace the wrong characters in CRLF source                                       | apps/playground/src/widgets/CodePane/CodePane.tsx:27 (CodePane)               |     1 |     5 | medium   |
| D2  | Escape can release Tab across separate focus visits                                                   | apps/playground/src/widgets/CodePane/CodePane.tsx:58 (CodePane)               |     1 |     4 | low      |
| D3  | Editor shortcuts can run during IME composition                                                       | apps/playground/src/widgets/CodePane/CodePane.tsx:23 (CodePane)               |     1 |     2 | low      |
| D4  | A horizontal scrollbar can misalign the gutter at the bottom                                          | apps/playground/src/widgets/CodePane/CodePane.module.css:44 (CodePane gutter) |     1 |     5 | medium   |
| D5  | Deferred Tab caret restoration can override a newer selection                                         | apps/playground/src/widgets/CodePane/CodePane.tsx:29 (CodePane)               |     1 |     2 | low      |
| D6  | Modifier+Enter allows the browser to insert a newline after committing.                               | apps/playground/src/widgets/CodePane/CodePane.tsx:23 (CodePane key)           |     2 |     3 | medium   |
| D7  | Tab indentation leaves the caret at the wrong position until the next frame.                          | apps/playground/src/widgets/CodePane/CodePane.tsx:29 (CodePane key)           |     2 |     2 | low      |
| D8  | The gutter marks an error even when the editor has no error.                                          | apps/playground/src/widgets/CodePane/CodePane.tsx:40 (CodePane)               |     3 |     2 | low      |
| D9  | Pressing a modifier key after Escape can prevent the next Tab from leaving the editor.                | apps/playground/src/widgets/CodePane/CodePane.tsx:22 (CodePane)               |     3 |     1 | low      |
| D10 | Tab can replace selected code without leaving an undo step                                            | apps/playground/src/widgets/CodePane/CodePane.tsx:47 (CodePane key)           |     6 |     4 | medium   |
| D11 | Uncommitted edits can move the error highlight onto unrelated code                                    | apps/playground/src/widgets/CodePane/CodePane.tsx:58 (CodePane)               |     6 |     5 | medium   |
| D12 | Imported code with CR line endings loses its gutter numbering                                         | apps/playground/src/widgets/CodePane/CodePane.tsx:50 (CodePane)               |     6 |     2 | low      |
| D13 | Long error tokens can force a narrow pane beyond its allotted width                                   | apps/playground/src/widgets/CodePane/CodePane.module.css:66 (.error)          |     6 |     1 | low      |
| D14 | Ctrl+Tab edits source in the focused editor                                                           | apps/playground/src/widgets/CodePane/CodePane.tsx:41 (CodePane key)           |     7 |     1 | medium   |
| D15 | The Controls story allows error lines with no corresponding gutter row                                | apps/playground/src/widgets/CodePane/CodePane.stories.tsx:45 (Controls)       |     8 |     1 | low      |
| D16 | The editor gives no indication of the keyboard way to move focus forward out of it, since Tab indents | apps/playground/src/widgets/CodePane/CodePane.tsx:41 (CodePane key)           |     9 |     1 | medium   |
| D17 | A native edit back to the original text can be lost after Tab indentation                             | apps/playground/src/widgets/CodePane/CodePane.tsx:47 (CodePane)               |    10 |     1 | medium   |
