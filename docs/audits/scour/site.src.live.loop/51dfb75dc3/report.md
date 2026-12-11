# site.src.live.loop: saturation

Repeated blind reviews of the area `site.src.live.loop` (10 files, 919 lines) at the frozen commit
`51dfb75dc3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.14. `skulkr scour report site.src.live.loop` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       14 |   3 |       14 |  14 |   0 |          – |      – |        – | $0.27 |    $0.02 |     2.2 |
|   2 | codex  |       12 |   3 |       18 |  10 |   8 |       21.1 |    3.1 |    14.8% | $0.34 |    $0.03 |     2.8 |
|   3 | codex  |       14 |   5 |       23 |  11 |   7 |       28.8 |    5.8 |    16.8% | $0.31 |    $0.04 |     2.6 |
|   4 | codex  |        9 |   6 |       30 |  17 |   8 |       43.5 |   13.5 |    26.4% | $0.55 |    $0.05 |     3.1 |
|   5 | codex  |       10 |   5 |       35 |  19 |  10 |       49.4 |   14.4 |    25.5% | $0.66 |    $0.06 |     4.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         2 |       14 |       18.1 |    4.0 |    22.4% |       – |
| all sources | Chao2     |         8 |       40 |        5.0 |   19.7 |    18.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                 | where                                      | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------|--------------------------------------------|------:|------:|----------|
| D1  | Resuming an interrupted blur fade can freeze a demo on its next cue                                    | site/src/live/loop.ts:170 (change)         |     – |     0 | medium   |
| D2  | Focusing before the initial stopped frame queues two callbacks                                         | site/src/live/loop.ts:146 (loop)           |     – |     0 | medium   |
| D3  | The logo's rainbow turns off while its link still has focus                                            | site/src/live/logo.ts:163 (start)          |     – |     0 | medium   |
| D4  | Keyboard focus activates the pointer halo at stale coordinates                                         | site/src/live/logo.ts:159 (start)          |     – |     0 | low      |
| D5  | The logo can stop before painting its first frame                                                      | site/src/live/logo.ts:181 (frame)          |     – |     0 | medium   |
| D6  | Enabling reduced motion leaves the old animated logo program running                                   | site/src/live/logo.ts:129 (recolor)        |     – |     0 | medium   |
| D7  | Rebuilding the logo for a theme change loses active hover and focus                                    | site/src/live/logo.ts:216 (rebuild)        |     – |     0 | low      |
| D8  | The logo mix has no history for panel scrubbing                                                        | site/src/live/logo.ts:109 (start)          |     1 |     5 | medium   |
| D9  | A long frame gap during blur settling permanently retires the demo's voices                            | site/src/live/loop.ts:120 (tick)           |     1 |     2 | medium   |
| D10 | The scrubber jumps from its rightmost value to its leftmost value while paused                         | site/src/live/play.ts:60 (scrubbed)        |     – |     0 | low      |
| D11 | Example dot buttons submit their enclosing form                                                        | site/src/live/start/row.ts:13 (row)        |     – |     0 | low      |
| D12 | A failed demo setup leaves its registered work running                                                 | site/src/live/demo.ts:59 (demo)            |     – |     0 | medium   |
| D13 | One throwing demo disposer prevents the rest from running                                              | site/src/live/demo.ts:61 (demo)            |     – |     0 | medium   |
| D14 | Blurring the logo bypasses the site's settle and rise behavior                                         | site/src/live/logo.ts:192 (playLogo)       |     4 |     1 | medium   |
| D15 | Play discards the speed the clock had before pause                                                     | site/src/live/play.ts:26 (playPause)       |     – |     0 | low      |
| D16 | The canvas demo can skip the start of its radial ripple                                                | site/src/live/start-canvas.ts:35 (run)     |     – |     0 | low      |
| D17 | Pausing from inside a frame callback leaves the loop running                                           | site/src/live/loop.ts:142 (loop)           |     – |     0 | low      |
| D18 | The canvas demo resets its backing bitmap on every frame.                                              | site/src/live/start/field.ts:51 (field)    |     – |     0 | low      |
| D19 | The logo stops updating while another mix is steering its hue                                          | site/src/live/logo.ts:181 (frame)          |     2 |     2 | medium   |
| D20 | The coupled logo and homepage explainer advance on separate clocks                                     | site/src/live/logo.ts:187 (frame)          |     1 |     2 | medium   |
| D21 | The wordmark cannot react to reduced-motion changes while idle.                                        | site/src/live/logo.ts:134 (playLogo)       |     1 |     3 | medium   |
| D22 | Stopping a demo leaves its startup failure message mounted.                                            | site/src/live/demo.ts:77 (demo)            |     – |     0 | low      |
| D23 | Resuming before the next settle frame can count an entire background gap.                              | site/src/live/loop.ts:138 (loop)           |     – |     0 | medium   |
| D24 | Stopping a loop midway through a blur fade leaves its mix fading.                                      | site/src/live/loop.ts:159 (loop)           |     1 |     1 | medium   |
| D25 | The play button can restore a stale speed after a debug-panel pause.                                   | site/src/live/play.ts:25 (toggle)          |     1 |     3 | medium   |
| D26 | Stopping the canvas starter leaves its pointer listeners and callback active.                          | site/src/live/start-canvas.ts:55 (run)     |     1 |     1 | low      |
| D27 | Stopping the DOM starter leaves a row of inert buttons.                                                | site/src/live/start-dom.ts:68 (run)        |     1 |     1 | low      |
| D28 | Stopping the canvas starter leaves the stage it created in the root.                                   | site/src/live/start-canvas.ts:56 (run)     |     – |     0 | low      |
| D29 | Resuming during a frame starts two animation chains, leaving a callback scheduled after teardown.      | site/src/live/loop.ts:120 (loop)           |     1 |     2 | low      |
| D30 | Focusing the logo starts a moving rainbow even when reduced motion is enabled.                         | site/src/live/logo.ts:171 (playLogo)       |     1 |     3 | medium   |
| D31 | The canvas starter keeps running an invisible demo when 2D context creation fails.                     | site/src/live/start/field.ts:17 (field)    |     1 |     2 | medium   |
| D32 | Blurring before the first sync can throw during settling                                               | site/src/live/settle.ts:66 (fadeToRest)    |     1 |     2 | medium   |
| D33 | The logo can discard a focus fade when it goes idle                                                    | site/src/live/logo.ts:198 (playLogo)       |     1 |     3 | medium   |
| D34 | The logo can revive a rainbow that was switched off during blur                                        | site/src/live/logo.ts:168 (playLogo)       |     1 |     2 | medium   |
| D35 | The idle logo can go blank when the pixel ratio changes.                                               | site/src/live/logo.ts:198 (playLogo)       |     2 |     3 | medium   |
| D36 | Composing demo options with a transport can throw on inherited history.                                | site/src/live/demo.ts:40 (demo)            |     2 |     1 | low      |
| D37 | An accelerating clock can retire voices before the loop finishes settling.                             | site/src/live/settle.ts:52 (fadeToRest)    |     2 |     1 | medium   |
| D38 | With reduced motion enabled, blur can retire voices that should remain available when focus returns.   | site/src/live/settle.ts:41 (fadeToRest)    |     3 |     1 | medium   |
| D39 | Pointer swell clips the outermost canvas dots at ordinary viewport widths.                             | site/src/live/start-canvas.ts:50 (run)     |     3 |     1 | low      |
| D40 | A stopped logo still supplies a stale hue phase.                                                       | site/src/live/logo.ts:96 (playLogo)        |     3 |     1 | low      |
| D41 | The logo exceeds its frame cap on a 70 Hz display.                                                     | site/src/live/logo.ts:197 (playLogo)       |     3 |     1 | low      |
| D42 | The held loop can advance a freshly mounted demo.                                                      | site/src/live/loop.ts:123 (loop)           |     3 |     1 | low      |
| D43 | Fake clock leaves the document timeline overridden after undo                                          | site/src/live/test-clock.ts:18 (fakeClock) |     – |     0 | medium   |
| D44 | Handoff copies the first subject's effective weight to every subject                                   | site/src/live/handoff.ts:15 (handoff)      |     – |     0 | medium   |
| D45 | Handoff resets the outgoing voice's playback rate                                                      | site/src/live/handoff.ts:28 (handoff)      |     – |     0 | low      |
| D46 | An invalid handoff duration can silence the outgoing scene before throwing                             | site/src/live/handoff.ts:22 (handoff)      |     – |     0 | low      |
| D47 | Re-cuing an outgoing scene moves it above intervening layers                                           | site/src/live/handoff.ts:27 (handoff)      |     – |     0 | medium   |
| D48 | An outgoing stateful patch loses its accumulated state at handoff                                      | site/src/live/handoff.ts:28 (handoff)      |     – |     0 | low      |
| D49 | Handoff applies the first subject's membership to every subject.                                       | site/src/live/handoff.ts:15 (handoff)      |     – |     0 | medium   |
| D50 | Rapid handoffs accumulate outgoing voices.                                                             | site/src/live/handoff.ts:27 (handoff)      |     – |     0 | medium   |
| D51 | Fake clock teardown removes fixtures it did not create.                                                | site/src/live/test-clock.ts:29 (fakeClock) |     – |     0 | low      |
| D52 | The logo's idle deadline is timed by a separate wall clock instead of the mix's clock                  | site/src/live/logo.ts:198 (frame)          |     4 |     1 | medium   |
| D53 | Hue steering seeks the logo to the requested phase one frame too early                                 | site/src/live/logo.ts:212 (frame)          |     4 |     2 | low      |
| D54 | When a demo fails, it removes content that belongs to the host element                                 | site/src/live/demo.ts:78 (demo)            |     4 |     1 | medium   |
| D55 | The Getting Started examples import a package that the installation step never installs                | site/src/live/start-dom.ts:2 (run)         |     4 |     1 | medium   |
| D56 | Pausing the sweep stops the blur fade from ever progressing                                            | site/src/live/settle.ts:47 (fadeToRest)    |     4 |     2 | medium   |
| D57 | The canvas halo stays on the old dots when the page scrolls under a pointer that does not move         | site/src/live/start/field.ts:39 (move)     |     4 |     2 | low      |
| D58 | With reduced motion enabled, the logo's pointer halo still animates                                    | site/src/live/logo.ts:169 (lit)            |     5 |     1 | medium   |
| D59 | When the logo program is rebuilt, it starts partway through its first pass instead of at the beginning | site/src/live/logo.ts:112 (start)          |     5 |     1 | medium   |
| D60 | On frames the logo does not paint, it also skips syncing its mix, so the mix's clock stalls            | site/src/live/logo.ts:199 (frame)          |     5 |     1 | low      |
| D61 | When the debug panel seeks a held demo, the demo is not redrawn, so the screen shows the old state     | site/src/live/loop.ts:153 (change)         |     5 |     1 | medium   |
| D62 | With reduced motion enabled, the wordmark can blink between its standing passes                        | site/src/live/logo.ts:44 (program)         |     5 |     1 | medium   |
