# site.src.live.examples.preview-picks: saturation

Repeated blind reviews of the area `site.src.live.examples.preview-picks` (4 files, 958 lines) at the frozen commit
`3e9260fb70`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.24. `skulkr scour report site.src.live.examples.preview-picks` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   4 |        6 |   6 |   0 |          – |      – |        – | $0.28 |    $0.05 |     2.4 |
|   2 | codex  |        7 |   6 |       12 |  11 |   1 |       25.8 |   13.8 |    71.6% | $0.36 |    $0.05 |     2.7 |
|   3 | codex  |        6 |   1 |       14 |   7 |   6 |       16.7 |    2.7 |    17.1% | $0.32 |    $0.07 |     3.0 |
|   4 | codex  |        8 |   6 |       20 |  13 |   5 |       32.7 |   12.7 |    34.5% | $0.47 |    $0.07 |     2.7 |
|   5 | codex  |        5 |   1 |       21 |  12 |   7 |       29.2 |    8.2 |    26.5% | $0.52 |    $0.09 |     3.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |         8 |       25 |        5.0 |    7.6 |    17.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                              | where                                                                                                   | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Changing the large blend preview leaves every previous preview running                                              | site/src/live/examples/blend-modes.ts:330 (choose)                                                      |     1 |     2 | high     |
| D2  | Subtract is presented as order-independent even where the two crossings differ                                      | site/src/live/examples/blend-modes.ts:86 (ORDERED)                                                      |     3 |     1 | medium   |
| D3  | The blend sweep slider jumps to the left when moved to its right endpoint                                           | site/src/live/examples/blend-modes.ts:352 (frame callback)                                              |     – |     0 | low      |
| D4  | Changing the large number preview leaves every previous preview running                                             | site/src/live/examples/number-rules.ts:327 (choose)                                                     |     1 |     2 | high     |
| D5  | The number sweep slider jumps to the left when moved to its right endpoint                                          | site/src/live/examples/number-rules.ts:349 (frame callback)                                             |     – |     0 | low      |
| D6  | Seeking to a time before a blend-mode selection clears that mode’s large preview.                                   | site/src/live/examples/blend-modes.ts:331 (choose)                                                      |     – |     0 | medium   |
| D7  | Seeking to a time before a number-rule selection clears that rule’s large preview.                                  | site/src/live/examples/number-rules.ts:328 (choose)                                                     |     – |     0 | medium   |
| D8  | Rapid Double hit presses silently discard flashes                                                                   | site/src/live/examples/hit-flash.ts:151 (choose)                                                        |     – |     0 | medium   |
| D9  | Double hit can throw before the first animation frame                                                               | site/src/live/examples/hit-flash.ts:192 (hit)                                                           |     – |     0 | low      |
| D10 | Changing hit-flash modes leaves every old mix running on the transport                                              | site/src/live/examples/hit-flash.ts:147 (choose)                                                        |     – |     0 | medium   |
| D11 | Auto can start partway through its first cycle.                                                                     | site/src/live/examples/hit-flash.ts:229 (start)                                                         |     – |     0 | medium   |
| D12 | Sequence maintains a separate frame-time origin                                                                     | site/src/live/examples/sequence.ts:86 (demo frame callback)                                             |     – |     0 | low      |
| D13 | The sequence slider can seek before retained history and throw                                                      | site/src/live/examples/sequence.ts:77 (scrub input handler)                                             |     – |     0 | medium   |
| D14 | The sequence slider moves without updating the bars while the stage is paused.                                      | site/src/live/examples/sequence.ts:75 (scrub input handler)                                             |     – |     0 | medium   |
| D15 | Keyboard scrubbing skips the sequence endpoint.                                                                     | site/src/live/examples/sequence.ts:103 (demo frame)                                                     |     – |     0 | medium   |
| D16 | The sequence keeps playing while the scrubber thumb is held.                                                        | site/src/live/examples/sequence.ts:89 (sequence input handlers)                                         |     – |     0 | medium   |
| D17 | The sequence advances once when initialized on an already paused stage.                                             | site/src/live/examples/sequence.ts:102 (sequence frame registration)                                    |     – |     0 | low      |
| D18 | The sequence comment misstates the relationship between the last two bars.                                          | site/src/live/examples/sequence.ts:48 (demo setup)                                                      |     – |     0 | low      |
| D19 | Sequence leaves its lanes and slider mounted after teardown.                                                        | site/src/live/examples/sequence.ts:77 (demo setup)                                                      |     1 |     2 | medium   |
| D20 | A discarded future pick shadows the preview that actually played.                                                   | site/src/live/examples/preview-picks.ts:18 (follow), site/src/live/examples/preview-picks.ts:28 (keep)  |     1 |     1 | medium   |
| D21 | Rewinding to an older pick restores a preview that the panel no longer lists.                                       | site/src/live/examples/blend-modes.ts:344 (start), site/src/live/examples/number-rules.ts:340 (start)   |     1 |     5 | medium   |
| D22 | Color dodge can show different crossings without the ordered label.                                                 | site/src/live/examples/blend-modes.ts:89 (ORDERED)                                                      |     1 |     2 | low      |
| D23 | Changing previews while paused retains obsolete mixes indefinitely.                                                 | site/src/live/examples/preview-picks.ts:17 (follow)                                                     |     2 |     4 | medium   |
| D24 | Picking a thumbnail while paused leaves the selected large preview undrawn.                                         | site/src/live/examples/blend-modes.ts:351 (choose); site/src/live/examples/number-rules.ts:347 (choose) |     2 |     1 | medium   |
| D25 | Lighter Color is labeled order-independent even though its partially covered crossings can differ.                  | site/src/live/examples/blend-modes.ts:89 (ORDERED)                                                      |     2 |     2 | low      |
| D26 | A later pick at the same paused timestamp masks an earlier pick during replay.                                      | site/src/live/examples/preview-picks.ts:18 (follow)                                                     |     2 |     1 | medium   |
| D27 | Playback advances faster than keyboard scrubbing can move the sequence backward.                                    | site/src/live/examples/sequence.ts:112 (slider input and change handlers)                               |     2 |     1 | low      |
| D28 | Dragging the sweep slider while paused leaves the disc at its old position.                                         | site/src/live/examples/blend-modes.ts:266 (start); site/src/live/examples/number-rules.ts:265 (start)   |     2 |     1 | medium   |
| D29 | Selecting a thumbnail while the debugger is held at a rewound time can make replay throw.                           | site/src/live/examples/blend-modes.ts:353 (choose), site/src/live/examples/number-rules.ts:349 (choose) |     3 |     1 | medium   |
| D30 | Burst accepts an unbounded queue of clicks while the debug clock is paused                                          | site/src/live/examples/burst.ts:88 (canvas click handler)                                               |     – |     0 | low      |
| D31 | A burst clicked before the first sync is never pruned.                                                              | site/src/live/examples/burst.ts:88 (canvas click handler)                                               |     – |     0 | low      |
| D32 | Repeated branching at one mix time accumulates discarded bursts.                                                    | site/src/live/examples/burst.ts:101 (demo frame)                                                        |     – |     0 | low      |
| D33 | Clicks recorded ahead of a rewind still count and stop new bursts from spawning                                     | site/src/live/examples/burst.ts:93 (canvas click handler)                                               |     – |     0 | medium   |
| D34 | Darker Color is shown without the ordered label even where its two crossings differ                                 | site/src/live/examples/blend-modes.ts:90 (ORDERED)                                                      |     4 |     1 | low      |
| D35 | Branching after a rewind leaves the abandoned preview mixes attached                                                | site/src/live/examples/preview-picks.ts:28 (keep)                                                       |     4 |     2 | medium   |
| D36 | The sequence stays frozen after a keyboard adjustment of the slider ends                                            | site/src/live/examples/sequence.ts:140 (change handler)                                                 |     4 |     1 | medium   |
| D37 | Seeking forward can replay a replacement preview before the picker recognizes it                                    | site/src/live/examples/preview-picks.ts:17 (follow)                                                     |     4 |     1 | medium   |
| D38 | The sequence lets a historical seek set its playback rate instead of restoring the rate itself                      | site/src/live/examples/sequence.ts:168 (frame callback)                                                 |     4 |     2 | medium   |
| D39 | Both pickers skip the focus-loss fade for their transport mixes                                                     | site/src/live/examples/number-rules.ts:397 (start frame options)                                        |     4 |     1 | low      |
| D40 | Color Burn is shown without the ordered label even though its edge pixels depend on order                           | site/src/live/examples/blend-modes.ts:90 (ORDERED)                                                      |     5 |     1 | low      |
| D41 | Stopping the burst demo leaves its canvas mounted                                                                   | site/src/live/examples/burst.ts:67 (demo setup)                                                         |     – |     0 | medium   |
| D42 | A debugger seek on a paused stage leaves the bursts and canvas showing the old time                                 | site/src/live/examples/burst.ts:100 (demo frame)                                                        |     – |     0 | medium   |
| D43 | Bursts whose sparks have already faded still count toward the burst limit, so rapid clicks stop spawning new bursts | site/src/live/examples/burst.ts:93 (canvas click handler)                                               |     – |     0 | low      |
| D44 | Burst fails silently, with no error shown, when the canvas context is unavailable                                   | site/src/live/examples/burst.ts:69 (demo setup)                                                         |     – |     0 | low      |
