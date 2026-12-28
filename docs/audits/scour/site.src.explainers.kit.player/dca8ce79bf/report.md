# site.src.explainers.kit.player: saturation

Repeated blind reviews of the area `site.src.explainers.kit.player` (4 files, 648 lines) at the frozen commit
`dca8ce79bf`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.40, or 40 occasions have run.
Stopped: D64 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.26. `skulkr ledger report site.src.explainers.kit.player` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       12 |  12 |       11 |  11 |   0 |          – |      – |        – | $0.16 |    $0.01 |     2.2 |
|   2 | codex  |       15 |   9 |       20 |  16 |   4 |       36.0 |   16.0 |    44.4% | $0.18 |    $0.02 |     2.2 |
|   3 | codex  |       15 |   4 |       24 |  12 |   9 |       29.3 |    5.3 |    17.6% | $0.31 |    $0.03 |     2.5 |
|   4 | codex  |       12 |   8 |       34 |  22 |   9 |       54.2 |   20.2 |    34.6% | $0.53 |    $0.03 |     3.4 |
|   5 | codex  |       10 |   4 |       38 |  23 |  11 |       57.2 |   19.2 |    31.5% | $0.42 |    $0.04 |     2.2 |
|   6 | codex  |        9 |   1 |       39 |  21 |  12 |       54.3 |   15.3 |    25.9% | $0.52 |    $0.05 |     3.4 |
|   7 | codex  |        9 |   2 |       41 |  19 |  15 |       51.3 |   10.3 |    20.3% | $0.52 |    $0.06 |     2.9 |
|   8 | codex  |        4 |   3 |       44 |  21 |  16 |       56.1 |   12.1 |    22.1% | $0.26 |    $0.07 |     1.7 |
|   9 | codex  |        6 |   3 |       47 |  21 |  19 |       57.3 |   10.3 |    20.4% | $0.43 |    $0.07 |     3.4 |
|  10 | codex  |        5 |   0 |       47 |  19 |  18 |       56.0 |    9.0 |    17.6% | $0.40 |    $0.08 |     3.4 |
|  11 | codex  |        5 |   2 |       49 |  21 |  18 |       60.1 |   11.1 |    19.1% | $0.41 |    $0.08 |     3.1 |
|  12 | codex  |        5 |   2 |       51 |  23 |  18 |       64.5 |   13.5 |    20.3% | $0.33 |    $0.09 |     2.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       11 |       18.2 |    7.2 |    20.6% |       – |
| all sources | Chao2     |        12 |       51 |       12.0 |   13.5 |    20.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                        | where                                                          | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------|------:|------:|----------|
| D1  | The explainer player runs on its own clock and computes repeat motion in the frame loop                                       | site/src/explainers/kit/playhead.ts:81 (Playhead.sync)         |     1 |     7 | high     |
| D2  | Once playback stops when the debugger-held mix has yet to reach the end                                                       | site/src/explainers/kit/playhead.ts:92 (Playhead.sync)         |     1 |     3 | medium   |
| D3  | Resuming a loop from an end scrub immediately jumps to the start                                                              | site/src/explainers/kit/playhead.ts:31 (advance)               |     1 |     2 | low      |
| D4  | A debugger branch can permanently skip scene events the player already ran                                                    | site/src/explainers/kit/player.ts:294 (Player.due)             |     1 |     3 | medium   |
| D5  | An external seek and branch can remove the end mark for the rest of the run                                                   | site/src/explainers/kit/player.ts:263 (Player.step)            |     1 |     1 | medium   |
| D6  | Holding a solo mix in the panel freezes just that voice's ledger readout                                                      | site/src/explainers/kit/player.ts:254 (Player.step)            |     1 |     2 | medium   |
| D7  | Following a debugger into a hidden frame probes subjects and saves a sync that never happened                                 | site/src/explainers/kit/player.ts:342 (Player.follow)          |     1 |     2 | medium   |
| D8  | The trace retains every recorded frame beyond its documented limit                                                            | site/src/explainers/kit/player.ts:454 (Player.keep)            |     1 |     3 | medium   |
| D9  | A throwing twin factory leaks the newly created main player                                                                   | site/src/explainers/kit/players.ts:35 (usePlayers)             |     1 |     2 | low      |
| D10 | Looping across an unplayed end skips the tail of the scene                                                                    | site/src/explainers/kit/playhead.ts:92 (Playhead.sync)         |     1 |     3 | medium   |
| D11 | Closing a player leaves its mix listeners installed                                                                           | site/src/explainers/kit/player.ts:153 (Player.close)           |     1 |     1 | low      |
| D12 | A throwing scene setup leaves resources acquired inside the player active                                                     | site/src/explainers/kit/player.ts:145 (Player.constructor)     |     1 |     2 | low      |
| D13 | Ledger mixes advance on independent clocks                                                                                    | site/src/explainers/kit/player.ts:122 (Player constructor)     |     2 |     2 | medium   |
| D14 | Player seeks into history the mix has already discarded                                                                       | site/src/explainers/kit/player.ts:371 (Player.back)            |     2 |     2 | medium   |
| D15 | Rewinding an unlisted player throws because it has no tape                                                                    | site/src/explainers/kit/player.ts:371 (Player.back)            |     2 |     1 | low      |
| D16 | Rewinding an entirely hidden run leaves elapsed host time ahead                                                               | site/src/explainers/kit/player.ts:364 (Player.back)            |     2 |     1 | medium   |
| D17 | A paused debugger seek can change the pose at the same mix time without redrawing                                             | site/src/explainers/kit/player.ts:215 (Player.moved)           |     2 |     2 | medium   |
| D18 | A write to a solo placeholder changes what later events read from it                                                          | site/src/explainers/kit/inert.ts:7 (inert)                     |     2 |     2 | low      |
| D19 | A listed end mark can be announced before held events execute                                                                 | site/src/explainers/kit/player.ts:263 (Player.step)            |     2 |     1 | medium   |
| D20 | Unlisted sampling mixes briefly appear in the debugger                                                                        | site/src/explainers/kit/player.ts:144 (Player constructor)     |     2 |     2 | low      |
| D21 | An attachment exception leaves the player suppressing debugger wakes                                                          | site/src/explainers/kit/player.ts:180 (Player.at)              |     2 |     1 | low      |
| D22 | Scheduling a cut beyond the song's duration suppresses its end marker.                                                        | site/src/explainers/kit/player.ts:147 (Player constructor)     |     3 |     1 | medium   |
| D23 | The first sync under a debugger hold can execute a scene event before it is due.                                              | site/src/explainers/kit/player.ts:241 (Player.step)            |     3 |     1 | medium   |
| D24 | An exception during attachment cleanup prevents mix teardown.                                                                 | site/src/explainers/kit/player.ts:156 (Player.close)           |     3 |     1 | low      |
| D25 | A debugger seek can leave the playhead outside the timeline bounds.                                                           | site/src/explainers/kit/playhead.ts:104 (Playhead.moved)       |     3 |     1 | low      |
| D26 | The explainer player advances a separate host clock and replays it in frame-loop math                                         | site/src/explainers/kit/player.ts:222 (Player.step)            |     – |     0 | medium   |
| D27 | The player creates unnamed mixes for ledger solos and course sampling                                                         | site/src/explainers/kit/player.ts:105 (Player.constructor)     |     – |     0 | medium   |
| D28 | Seeking backward leaves future poses on subjects not yet probed                                                               | site/src/explainers/kit/player.ts:327 (Player.read)            |     – |     0 | medium   |
| D29 | The tab-hide explainer loses its rebase when replayed after a backward scrub                                                  | site/src/explainers/kit/player.ts:207 (Player.step)            |     – |     0 | medium   |
| D30 | A scene event can fire twice at an exact frame boundary                                                                       | site/src/explainers/kit/player.ts:209 (Player.step)            |     – |     0 | medium   |
| D31 | The tab-hide explainer cannot scrub back into an initially hidden interval                                                    | site/src/explainers/kit/player.ts:290 (Player.back)            |     – |     0 | medium   |
| D32 | Trace sampling stops when the debugger speeds up playback                                                                     | site/src/explainers/kit/player.ts:241 (Player.step)            |     – |     0 | medium   |
| D33 | Small forward scrubs are reported as normal playback to audio attachments                                                     | site/src/explainers/kit/player.ts:153 (Player.at)              |     – |     0 | medium   |
| D34 | An explicit scene transport makes the player throw                                                                            | site/src/explainers/kit/player.ts:105 (Player.constructor)     |     – |     0 | low      |
| D35 | Resuming from a scrub inside a hidden interval shortens the simulated gap                                                     | site/src/explainers/kit/player.ts:307 (Player.back)            |     4 |     1 | medium   |
| D36 | A held debugger clock still lets the player fire upcoming scene events                                                        | site/src/explainers/kit/player.ts:207 (Player.step)            |     – |     0 | medium   |
| D37 | The trace retains every recorded sample past its stated limit                                                                 | site/src/explainers/kit/player.ts:351 (Player.keep)            |     4 |     1 | low      |
| D38 | Debugger jumps can skip pending scene events permanently                                                                      | site/src/explainers/kit/player.ts:277 (Player.follow)          |     – |     0 | medium   |
| D39 | External seeks can leave the trace behind the displayed pose                                                                  | site/src/explainers/kit/player.ts:283 (Player.follow)          |     – |     0 | medium   |
| D40 | Debugger movement leaves the frame's hidden flag at its old value                                                             | site/src/explainers/kit/player.ts:279 (Player.follow)          |     – |     0 | medium   |
| D41 | The end mark is late for a scene that rebases                                                                                 | site/src/explainers/kit/player.ts:236 (Player.step)            |     4 |     1 | medium   |
| D42 | A returned frame's pose changes when the next frame is played                                                                 | site/src/explainers/kit/player.ts:192 (Player.frame)           |     – |     0 | medium   |
| D43 | The mix flashes into the debug registry during an unlisted run                                                                | site/src/explainers/kit/player.ts:123 (Player.constructor)     |     – |     0 | medium   |
| D44 | A scene with a shared transport throws on its first frame                                                                     | site/src/explainers/kit/player.ts:232 (Player.step)            |     – |     0 | medium   |
| D45 | A debugger jump bypasses the attachment's jump notification.                                                                  | site/src/explainers/kit/player.ts:266 (Player.follow)          |     – |     0 | medium   |
| D46 | An earlier frame retains live trace arrays that can change after the frame is returned.                                       | site/src/explainers/kit/player.ts:187 (Player.frame)           |     – |     0 | medium   |
| D47 | A numeric timeline channel disappears when its voice starts late.                                                             | site/src/explainers/kit/player.ts:408 (coursesOver)            |     – |     0 | low      |
| D48 | Requesting an infinite time hangs the player.                                                                                 | site/src/explainers/kit/player.ts:156 (Player.at)              |     – |     0 | low      |
| D49 | After a slow frame, once-mode playback overshoots and shows motion past the slider's end                                      | site/src/explainers/kit/playhead.ts:104 (Playhead.sync)        |     4 |     3 | medium   |
| D50 | Scrubbing forward out of a live hidden interval drops the host time that elapsed while hidden                                 | site/src/explainers/kit/player.ts:289 (Player.sync)            |     4 |     1 | medium   |
| D51 | An event that only runs on replay can be skipped on the loop's second lap                                                     | site/src/explainers/kit/player.ts:474 (Player.due)             |     4 |     3 | medium   |
| D52 | The Time twin player keeps advancing while the main mix is held                                                               | site/src/explainers/kit/players.ts:44 (usePlayers)             |     4 |     3 | medium   |
| D53 | A fractional scrub records Signal's previous host input at the new position                                                   | site/src/explainers/kit/player.ts:240 (Player.seek)            |     4 |     2 | medium   |
| D54 | The fade-call demo starts its fade one frame before the selected time                                                         | site/src/explainers/kit/player.ts:285 (Player.sync)            |     4 |     2 | medium   |
| D55 | A fractional seek moves the slider while the held mix stays where it was                                                      | site/src/explainers/kit/playhead.ts:71 (Playhead.seek)         |     4 |     1 | low      |
| D56 | A slow sync can leave repeat playback stuck past the end instead of wrapping                                                  | site/src/explainers/kit/playhead.ts:113 (Playhead.sync)        |     4 |     2 | medium   |
| D57 | A long frame can evict the loop start from the tape before the wrap seeks back to it                                          | site/src/explainers/kit/playhead.ts:94 (Playhead.sync)         |     5 |     2 | medium   |
| D58 | A paused debugger seek writes the wrong input into the signal trace                                                           | site/src/explainers/kit/player.ts:541 (Player.follow)          |     5 |     1 | medium   |
| D59 | Hidden frames mark after-sync events as consumed without running them                                                         | site/src/explainers/kit/player.ts:287 (Player.sync)            |     5 |     2 | medium   |
| D60 | Releasing a held signal mix samples the old input before the new one is written                                               | site/src/explainers/kit/player.ts:298 (Player.sync)            |     5 |     2 | medium   |
| D61 | A debugger rewind picks the host clock offset recorded after a rebase, so the rewound position maps to the wrong host time    | site/src/explainers/kit/player.ts:510 (Player.follow)          |     6 |     1 | medium   |
| D62 | Backward scrubs treat skipped visible samples as hidden frames                                                                | site/src/explainers/kit/player.ts:581 (Player.back)            |     7 |     1 | medium   |
| D63 | The paused slider rounds a debugger seek down to a sample boundary, so it shows a different position from the mix             | site/src/explainers/kit/playhead.ts:127 (Playhead.moved)       |     7 |     1 | low      |
| D64 | The boomerang undoes a live voice toggle while the checkbox stays off                                                         | site/src/explainers/kit/player.ts:404 (Player.reverse)         |     8 |     5 | medium   |
| D65 | Forward scrubbing advances at the debugger's playback rate instead of seeking to the requested time                           | site/src/explainers/kit/player.ts:508 (Player.step)            |     8 |     5 | medium   |
| D66 | The end marker is scheduled at the wrong mix time at non-unit rates                                                           | site/src/explainers/kit/player.ts:339 (Player.sync)            |     8 |     5 | medium   |
| D67 | Scrubbing a hidden interval reports the last visible sync as the scrub position                                               | site/src/explainers/kit/player.ts:237 (Player.seekFrame)       |     9 |     2 | medium   |
| D68 | Resuming after a scrub into a hidden interval can count time before playback started                                          | site/src/explainers/kit/player.ts:288 (Player.sync)            |     9 |     2 | medium   |
| D69 | A forward scrub through Time's hidden interval can miss its requested frame                                                   | site/src/explainers/kit/player.ts:510 (Player.step)            |     9 |     1 | medium   |
| D70 | While a debugger hold is active, a forward scrub walks through the simulated hidden interval instead of treating it as hidden | site/src/explainers/kit/player.ts:497 (Player.step)            |    11 |     1 | medium   |
| D71 | A host edit made after an explainer rewind can permanently erase a scene event                                                | site/src/explainers/kit/player.ts:559 (Player.due)             |    11 |     1 | medium   |
| D72 | Reverse playback reports the wrong time inside a simulated hidden interval                                                    | site/src/explainers/kit/player.ts:408 (Player.reverse)         |    12 |     1 | low      |
| D73 | A voice toggle leaves the current trace sample stale                                                                          | site/src/explainers/kit/player.ts:366 (Player.setVoiceEnabled) |    12 |     1 | low      |
