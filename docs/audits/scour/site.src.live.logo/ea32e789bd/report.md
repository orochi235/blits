# site.src.live.logo: saturation

Repeated blind reviews of the area `site.src.live.logo` (3 files, 439 lines) at the frozen commit
`ea32e789bd`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D23 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.25. `skulkr ledger report site.src.live.logo` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.24 |    $0.03 |     1.8 |
|   2 | codex  |       11 |   6 |       13 |   8 |   5 |       16.2 |    3.2 |    19.8% | $0.25 |    $0.04 |     1.6 |
|   3 | codex  |        9 |   1 |       14 |   5 |   5 |       15.7 |    1.7 |     9.3% | $0.21 |    $0.05 |     1.3 |
|   4 | codex  |        8 |   1 |       15 |   4 |   4 |       16.5 |    1.5 |     6.7% | $0.26 |    $0.06 |     1.9 |
|   5 | codex  |        7 |   0 |       15 |   4 |   2 |       18.2 |    3.2 |     7.4% | $0.23 |    $0.08 |     1.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        16 |       37 |       48.3 |   11.3 |    10.4% |       – |
| all sources | Chao2     |        16 |       37 |        5.0 |   11.3 |    10.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                        | where                                          | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------|------------------------------------------------|------:|------:|----------|
| D1  | The logo's rainbow turns off while its link still has focus                                                   | site/src/live/logo.ts:163 (start)              |     – |     0 | medium   |
| D2  | Keyboard focus activates the pointer halo at stale coordinates                                                | site/src/live/logo.ts:159 (start)              |     – |     0 | low      |
| D3  | The logo can stop before painting its first frame                                                             | site/src/live/logo.ts:181 (frame)              |     – |     0 | medium   |
| D4  | Enabling reduced motion leaves the old animated logo program running                                          | site/src/live/logo.ts:129 (recolor)            |     – |     0 | medium   |
| D5  | Rebuilding the logo for a theme change loses active hover and focus                                           | site/src/live/logo.ts:216 (rebuild)            |     – |     0 | low      |
| D6  | The logo mix has no history for panel scrubbing                                                               | site/src/live/logo.ts:109 (start)              |     – |     0 | medium   |
| D7  | Blurring the logo bypasses the site's settle and rise behavior                                                | site/src/live/logo.ts:192 (playLogo)           |     – |     0 | medium   |
| D8  | The logo stops updating while another mix is steering its hue                                                 | site/src/live/logo.ts:181 (frame)              |     – |     0 | medium   |
| D9  | The coupled logo and homepage explainer advance on separate clocks                                            | site/src/live/logo.ts:187 (frame)              |     – |     0 | medium   |
| D10 | The wordmark cannot react to reduced-motion changes while idle.                                               | site/src/live/logo.ts:134 (playLogo)           |     – |     0 | medium   |
| D11 | Focusing the logo starts a moving rainbow even when reduced motion is enabled.                                | site/src/live/logo.ts:171 (playLogo)           |     – |     0 | medium   |
| D12 | The logo can discard a focus fade when it goes idle                                                           | site/src/live/logo.ts:198 (playLogo)           |     – |     0 | medium   |
| D13 | The logo can revive a rainbow that was switched off during blur                                               | site/src/live/logo.ts:168 (playLogo)           |     – |     0 | medium   |
| D14 | The idle logo can go blank when the pixel ratio changes.                                                      | site/src/live/logo.ts:198 (playLogo)           |     – |     0 | medium   |
| D15 | A stopped logo still supplies a stale hue phase.                                                              | site/src/live/logo.ts:96 (playLogo)            |     – |     0 | low      |
| D16 | The logo exceeds its frame cap on a 70 Hz display.                                                            | site/src/live/logo.ts:197 (playLogo)           |     – |     0 | low      |
| D17 | The logo's idle deadline is timed by a separate wall clock instead of the mix's clock                         | site/src/live/logo.ts:198 (frame)              |     – |     0 | medium   |
| D18 | Hue steering seeks the logo to the requested phase one frame too early                                        | site/src/live/logo.ts:212 (frame)              |     – |     0 | low      |
| D19 | With reduced motion enabled, the logo's pointer halo still animates                                           | site/src/live/logo.ts:169 (lit)                |     – |     0 | medium   |
| D20 | When the logo program is rebuilt, it starts partway through its first pass instead of at the beginning        | site/src/live/logo.ts:112 (start)              |     – |     0 | medium   |
| D21 | On frames the logo does not paint, it also skips syncing its mix, so the mix's clock stalls                   | site/src/live/logo.ts:199 (frame)              |     – |     0 | low      |
| D22 | With reduced motion enabled, the wordmark can blink between its standing passes                               | site/src/live/logo.ts:44 (program)             |     – |     0 | medium   |
| D23 | A standing logo bypasses the blur fade                                                                        | site/src/live/logo.ts:267 (playLogo / frame)   |     1 |     5 | medium   |
| D24 | The Home logo skips the required blur settle                                                                  | site/src/live/logo.ts:286 (playLogo / go)      |     1 |     5 | medium   |
| D25 | A paused Home logo can miss a keyboard-focus repaint                                                          | site/src/live/logo.ts:247 (playLogo / frame)   |     1 |     5 | medium   |
| D26 | A stationary pointer can leave a bright halo frozen after it exits                                            | site/src/live/logo.ts:267 (playLogo / frame)   |     1 |     4 | medium   |
| D27 | Nap deadlines use mix milliseconds as wall milliseconds                                                       | site/src/live/logo.ts:273 (playLogo / frame)   |     1 |     4 | medium   |
| D28 | A theme rebuild leaves the caller's canvas detached after teardown                                            | site/src/live/logo.ts:354 (playLogo / rebuild) |     1 |     3 | low      |
| D29 | A failed theme rebuild leaves a stray canvas and queues the working sign for removal                          | site/src/live/logo.ts:357 (playLogo / rebuild) |     1 |     3 | medium   |
| D30 | A standalone logo can cancel its own blur settle by stopping while its gain is still changing                 | site/src/live/logo.ts:267 (playLogo / frame)   |     2 |     2 | medium   |
| D31 | The logo uses a separate clock, not the mix's, to decide whether the halo has finished fading                 | site/src/live/logo.ts:183 (playLogo / follow)  |     2 |     1 | medium   |
| D32 | The logo's loop renders inside its sync callback instead of in a separate paint                               | site/src/live/logo.ts:255 (playLogo / frame)   |     2 |     1 | medium   |
| D33 | Seeking back to a past hover draws the halo at the current pointer position instead of the one from that time | site/src/live/logo.ts:179 (playLogo / start)   |     2 |     1 | medium   |
| D34 | A second rebuild can remove the last painted canvas before its successor has painted                          | site/src/live/logo.ts:340 (playLogo / rebuild) |     2 |     3 | low      |
| D35 | Stopping the logo from its draw callback can restart the stopped logo                                         | site/src/live/logo.ts:259 (playLogo / frame)   |     2 |     3 | medium   |
| D36 | The standalone logo can go idle while a hue sweep or hover layer is still on screen                           | site/src/live/logo.ts:262 (playLogo → frame)   |     3 |     2 | medium   |
| D37 | A stationary pointer's halo starts at the top-left when the logo loads underneath it                          | site/src/live/logo.ts:191 (start)              |     4 |     1 | low      |
