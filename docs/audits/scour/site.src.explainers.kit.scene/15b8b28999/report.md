# site.src.explainers.kit.scene: saturation

Repeated blind reviews of the area `site.src.explainers.kit.scene` (5 files, 750 lines) at the frozen commit
`15b8b28999`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (15.4%). The next defect should cost about $0.09. `skulkr scour report site.src.explainers.kit.scene` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       17 |  17 |       17 |  17 |   0 |          – |      – |        – | $0.30 |    $0.02 |     2.3 |
|   2 | codex  |       17 |  11 |       28 |  22 |   6 |       48.2 |   20.2 |    41.9% | $0.32 |    $0.02 |     2.6 |
|   3 | codex  |       18 |   4 |       32 |  15 |  12 |       38.3 |    6.3 |    15.4% | $0.25 |    $0.03 |     2.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       32 |       38.3 |    6.3 |    15.4% |       – |
| all sources | Chao2     |         3 |       32 |        3.0 |    6.3 |    15.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                  | where                                                      | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------|------------------------------------------------------------|------:|------:|----------|
| D1  | Ledger formatting can call inherited Object methods as formatters                       | site/src/explainers/kit/Ledger.tsx:18 (Ledger)             |     1 |     1 | low      |
| D2  | Ledger toggle rows discard additional voices with the same name                         | site/src/explainers/kit/Ledger.tsx:93 (rows)               |     1 |     2 | low      |
| D3  | The explainer player advances a separate host clock and replays it in frame-loop math   | site/src/explainers/kit/player.ts:222 (Player.step)        |     1 |     3 | medium   |
| D4  | The player creates unnamed mixes for ledger solos and course sampling                   | site/src/explainers/kit/player.ts:105 (Player.constructor) |     1 |     3 | medium   |
| D5  | Seeking backward leaves future poses on subjects not yet probed                         | site/src/explainers/kit/player.ts:327 (Player.read)        |     1 |     3 | medium   |
| D6  | The tab-hide explainer loses its rebase when replayed after a backward scrub            | site/src/explainers/kit/player.ts:207 (Player.step)        |     1 |     2 | medium   |
| D7  | A scene event can fire twice at an exact frame boundary                                 | site/src/explainers/kit/player.ts:209 (Player.step)        |     1 |     3 | medium   |
| D8  | The ledger ignores literal CSS voice colors                                             | site/src/explainers/kit/Ledger.tsx:54 (Ledger)             |     1 |     1 | low      |
| D9  | The tab-hide explainer cannot scrub back into an initially hidden interval              | site/src/explainers/kit/player.ts:290 (Player.back)        |     1 |     3 | medium   |
| D10 | Trace sampling stops when the debugger speeds up playback                               | site/src/explainers/kit/player.ts:241 (Player.step)        |     1 |     1 | medium   |
| D11 | Small forward scrubs are reported as normal playback to audio attachments               | site/src/explainers/kit/player.ts:153 (Player.at)          |     1 |     1 | medium   |
| D12 | An explicit scene transport makes the player throw                                      | site/src/explainers/kit/player.ts:105 (Player.constructor) |     1 |     1 | low      |
| D13 | The focus fade scales rendered poses outside the explainer mixes                        | site/src/explainers/kit/settle.ts:89 (settled)             |     1 |     1 | medium   |
| D14 | The settle mix stops updating the display once its animation goes idle                  | site/src/explainers/kit/settle.ts:75 (useSettle)           |     1 |     2 | low      |
| D15 | Resuming from a scrub inside a hidden interval shortens the simulated gap               | site/src/explainers/kit/player.ts:307 (Player.back)        |     1 |     1 | medium   |
| D16 | A held debugger clock still lets the player fire upcoming scene events                  | site/src/explainers/kit/player.ts:207 (Player.step)        |     1 |     2 | medium   |
| D17 | Settling detaches a channel's scale method from its receiver                            | site/src/explainers/kit/settle.ts:90 (settled)             |     1 |     2 | low      |
| D18 | The trace retains every recorded sample past its stated limit                           | site/src/explainers/kit/player.ts:351 (Player.keep)        |     2 |     2 | low      |
| D19 | Debugger jumps can skip pending scene events permanently                                | site/src/explainers/kit/player.ts:277 (Player.follow)      |     2 |     1 | medium   |
| D20 | External seeks can leave the trace behind the displayed pose                            | site/src/explainers/kit/player.ts:283 (Player.follow)      |     2 |     2 | medium   |
| D21 | Debugger movement leaves the frame's hidden flag at its old value                       | site/src/explainers/kit/player.ts:279 (Player.follow)      |     2 |     2 | medium   |
| D22 | The end mark is late for a scene that rebases                                           | site/src/explainers/kit/player.ts:236 (Player.step)        |     2 |     1 | medium   |
| D23 | A returned frame's pose changes when the next frame is played                           | site/src/explainers/kit/player.ts:192 (Player.frame)       |     2 |     2 | medium   |
| D24 | The mix flashes into the debug registry during an unlisted run                          | site/src/explainers/kit/player.ts:123 (Player.constructor) |     2 |     2 | medium   |
| D25 | Settling leaves the solo lamps lit                                                      | site/src/explainers/kit/settle.ts:86 (settled)             |     2 |     1 | medium   |
| D26 | Signal's lamps never settle on window blur                                              | site/src/explainers/kit/settle.ts:93 (settled)             |     2 |     1 | medium   |
| D27 | Settling ignores the weight threshold of a last channel                                 | site/src/explainers/kit/settle.ts:90 (settled)             |     2 |     2 | medium   |
| D28 | A scene with a shared transport throws on its first frame                               | site/src/explainers/kit/player.ts:232 (Player.step)        |     2 |     2 | medium   |
| D29 | A debugger jump bypasses the attachment's jump notification.                            | site/src/explainers/kit/player.ts:266 (Player.follow)      |     3 |     1 | medium   |
| D30 | An earlier frame retains live trace arrays that can change after the frame is returned. | site/src/explainers/kit/player.ts:187 (Player.frame)       |     3 |     1 | medium   |
| D31 | A numeric timeline channel disappears when its voice starts late.                       | site/src/explainers/kit/player.ts:408 (coursesOver)        |     3 |     1 | low      |
| D32 | Requesting an infinite time hangs the player.                                           | site/src/explainers/kit/player.ts:156 (Player.at)          |     3 |     1 | low      |
