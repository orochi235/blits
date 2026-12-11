# site.src.live.guides.redraw: saturation

Repeated blind reviews of the area `site.src.live.guides.redraw` (5 files, 881 lines) at the frozen commit
`1f95fb5bf0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Stopped: D32 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.30. `skulkr scour report site.src.live.guides.redraw` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.34 |    $0.07 |     3.3 |
|   2 | codex  |        4 |   1 |        6 |   3 |   3 |        6.8 |    0.8 |    11.1% | $0.35 |    $0.11 |     3.6 |
|   3 | codex  |        5 |   3 |        9 |   6 |   1 |       14.0 |    5.0 |    36.7% | $0.25 |    $0.10 |     2.7 |
|   4 | codex  |        4 |   4 |       13 |  10 |   1 |       29.9 |   16.9 |    52.1% | $0.50 |    $0.11 |     2.8 |
|   5 | codex  |        4 |   2 |       15 |  10 |   3 |       28.3 |   13.3 |    39.5% | $0.42 |    $0.12 |     2.3 |
|   6 | codex  |        4 |   2 |       17 |  11 |   3 |       33.8 |   16.8 |    38.1% | $0.47 |    $0.14 |     2.8 |
|   7 | codex  |        5 |   3 |       20 |  12 |   5 |       32.3 |   12.3 |    34.0% | $0.49 |    $0.14 |     8.3 |
|   8 | codex  |        2 |   1 |       21 |  12 |   6 |       31.5 |   10.5 |    31.8% | $0.43 |    $0.15 |     2.1 |
|   9 | codex  |        5 |   2 |       23 |  12 |   7 |       32.1 |    9.1 |    27.6% | $0.52 |    $0.16 |     2.9 |
|  10 | codex  |        3 |   1 |       24 |  12 |   8 |       32.1 |    8.1 |    25.5% | $0.50 |    $0.18 |     3.4 |
|  11 | codex  |        5 |   2 |       26 |  14 |   6 |       40.8 |   14.8 |    28.0% | $0.53 |    $0.18 |     3.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         8 |       18 |       28.9 |   10.9 |    28.0% |       – |
| all sources | Chao2     |        11 |       26 |       11.0 |   14.8 |    28.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                         | where                                                                  | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------|------:|------:|----------|
| D1  | Catch up advances the demo from a host-maintained clock                                                                                        | site/src/live/guides/frame-loop.ts:140 (endHiddenPlay and catchHidden) |     1 |     3 | medium   |
| D2  | Selecting Catch up after returning can apply an already discarded gap                                                                          | site/src/live/guides/frame-loop.ts:146 (catchHidden)                   |     1 |     3 | medium   |
| D3  | The typing effect exposes partial words to assistive technology                                                                                | site/src/live/guides/in-order.ts:43 (typed)                            |     1 |     1 | low      |
| D4  | A card's hover target moves beyond the stationary button                                                                                       | site/src/live/guides/react-stage.tsx:174 (Card)                        |     1 |     1 | low      |
| D5  | A later change can be discarded by a draw earlier in the same browser frame                                                                    | site/src/live/guides/redraw.ts:14 (request)                            |     1 |     2 | medium   |
| D6  | The hover effect can reappear after the pointer leaves during the focus fade.                                                                  | site/src/live/guides/react-stage.tsx:197 (Card onPointerLeave)         |     2 |     1 | medium   |
| D7  | Pick up can retain catch-up time committed during the same hide                                                                                | site/src/live/guides/frame-loop.ts:184 (stopped)                       |     3 |     1 | low      |
| D8  | The report scrubber snaps back while the debug panel holds its mix                                                                             | site/src/live/guides/in-order.ts:185 (onInput)                         |     3 |     2 | medium   |
| D9  | Rewinding a paused mix keeps the guide drawing indefinitely                                                                                    | site/src/live/guides/frame-loop.ts:89 (idle)                           |     3 |     1 | medium   |
| D10 | Scrubbing back exposes expired history on the next drag                                                                                        | site/src/live/guides/scrubbing.ts:88 (frame callback)                  |     – |     0 | high     |
| D11 | The scrubber offers times before the mix was created.                                                                                          | site/src/live/guides/scrubbing.ts:88 (demo frame callback)             |     – |     0 | high     |
| D12 | Keyboard scrubbing snaps back to the live edge between keystrokes                                                                              | site/src/live/guides/scrubbing.ts:80 (seek and release handlers)       |     – |     0 | medium   |
| D13 | Scrubbing a paused demo moves the mix without updating the dots                                                                                | site/src/live/guides/scrubbing.ts:85 (frame callback)                  |     – |     0 | medium   |
| D14 | Stopping the demo leaves its controls on a reused root                                                                                         | site/src/live/guides/scrubbing.ts:57 (demo setup)                      |     – |     0 | low      |
| D15 | A hop clicked before the first frame can expire before it appears                                                                              | site/src/live/guides/scrubbing.ts:64 (dot click handler)               |     – |     0 | low      |
| D16 | An interrupted drag can leave playback held after focus returns                                                                                | site/src/live/guides/scrubbing.ts:82 (scrubber release listeners)      |     – |     0 | low      |
| D17 | Releasing the scrubber at its starting value can leave playback held.                                                                          | site/src/live/guides/scrubbing.ts:80 (scrubber listener registration)  |     – |     0 | medium   |
| D18 | Keyboard scrubbing cannot advance through recorded hops.                                                                                       | site/src/live/guides/scrubbing.ts:88 (demo frame callback)             |     – |     0 | medium   |
| D19 | Rewinding the physics demo can leave the Tidy label out of sync with the blend target.                                                         | site/src/live/guides/physics.ts:103 (Tidy click handler)               |     – |     0 | medium   |
| D20 | The stage controls cover most of the Tidy button’s click target.                                                                               | site/src/live/guides/physics.ts:32 (demo setup)                        |     – |     0 | medium   |
| D21 | Losing focus after a seek overwrites the physics demo’s recorded future.                                                                       | site/src/live/guides/physics.ts:133 (demo frame registration)          |     – |     0 | medium   |
| D22 | Repeated gusts can push boxes over the walls and out of the demo.                                                                              | site/src/live/guides/physics.ts:105 (canvas click handler)             |     – |     0 | medium   |
| D23 | Tidy rows omit a column when it fits exactly.                                                                                                  | site/src/live/guides/physics-spots.ts:17 (spotsFor)                    |     – |     0 | low      |
| D24 | The temporary blur fade changes the Tidy button label.                                                                                         | site/src/live/guides/physics.ts:97 (tidy)                              |     – |     0 | low      |
| D25 | Keyboard users cannot trigger a gust.                                                                                                          | site/src/live/guides/physics.ts:105 (demo setup)                       |     – |     0 | medium   |
| D26 | Seeking from the panel while the stage is paused leaves the physics demo showing its previous pose.                                            | site/src/live/guides/physics.ts:110 (animation frame registration)     |     – |     0 | medium   |
| D27 | Resizing the paused physics demo stretches the boxes.                                                                                          | site/src/live/guides/physics.ts:114 (animation frame)                  |     – |     0 | low      |
| D28 | The recorded window keeps moving while the scrubber thumb is held.                                                                             | site/src/live/guides/scrubbing.ts:100 (scrubber pointerdown handler)   |     – |     0 | low      |
| D29 | A paused debug-panel seek leaves the scrubbing guide's dots and controls stale.                                                                | site/src/live/guides/scrubbing.ts:116 (demo frame registration)        |     – |     0 | medium   |
| D30 | A gust accepted before the first frame can expire without pushing anything.                                                                    | site/src/live/guides/physics.ts:105 (canvas click handler)             |     – |     0 | low      |
| D31 | Cue a trip can stack several trips while the debug panel holds playback                                                                        | site/src/live/guides/frame-loop.ts:108 (show)                          |     4 |     2 | medium   |
| D32 | Data loaded cuts off the scrub range even when the debug panel's hold keeps the recorded future                                                | site/src/live/guides/in-order.ts:145 (onLoad)                          |     4 |     5 | medium   |
| D33 | Branching during a recorded focus fade turns breathing off                                                                                     | site/src/live/guides/react-stage.tsx:279 (BreatheSwitch)               |     4 |     3 | medium   |
| D34 | Moving the pointer back onto a card while the window is unfocused can defeat the card's settle fade                                            | site/src/live/guides/react-stage.tsx:193 (Card)                        |     4 |     3 | low      |
| D35 | Focus recovery can cancel a recorded fade that a seek has restored                                                                             | site/src/live/guides/frame-loop.ts:180 (going)                         |     5 |     2 | medium   |
| D36 | Seeking to before a hover can leave the card flat while the pointer is still over it                                                           | site/src/live/guides/react-stage.tsx:115 (reconcileHover)              |     5 |     2 | low      |
| D37 | Returning to a hidden tab before its next frame lets the trip jump ahead                                                                       | site/src/live/guides/frame-loop.ts:199 (focus)                         |     6 |     3 | medium   |
| D38 | Refocusing the React demo after a debug seek replaces the recorded future                                                                      | site/src/live/guides/react-stage.tsx:93 (StageProvider)                |     6 |     1 | medium   |
| D39 | Pausing just after the Hide timeout expires can discard the hidden interval that Catch up should apply                                         | site/src/live/guides/frame-loop.ts:143 (Hide timeout and stopped)      |     7 |     1 | low      |
| D40 | Data loaded can change a rewound mix held by the panel without recording the change                                                            | site/src/live/guides/in-order.ts:144 (onLoad)                          |     7 |     2 | medium   |
| D41 | Copying the report can duplicate its revealed text                                                                                             | site/src/live/guides/in-order.ts:53 (typed)                            |     7 |     1 | low      |
| D42 | Losing pointer capture can leave the in-order scrubber holding playback                                                                        | site/src/live/guides/in-order.ts:217 (end)                             |     8 |     1 | low      |
| D43 | Pausing partway through a simulated hide visibly advances the trip                                                                             | site/src/live/guides/frame-loop.ts:161 (stopped)                       |     9 |     1 | low      |
| D44 | Stopping breathing after a panel seek can be missing from the recorded run                                                                     | site/src/live/guides/react-stage.tsx:256 (Breathe)                     |     9 |     1 | medium   |
| D45 | Each keyboard edit of the in-order range resumes playback instead of keeping the scrub held                                                    | site/src/live/guides/in-order.ts:214 (range change handler)            |    10 |     1 | medium   |
| D46 | Grabbing the in-order scrubber thumb does not hold playback until the first input event arrives                                                | site/src/live/guides/in-order.ts:204 (pointerdown handler)             |    11 |     1 | low      |
| D47 | Restarting breathing while the debug panel holds playback can leave two looping breathe voices                                                 | site/src/live/guides/react-stage.tsx:253 (Breathe)                     |    11 |     1 | medium   |
| D48 | While the debug panel holds the mix, the report slider snaps back to the mix's position instead of staying where the user dragged it           | site/src/live/guides/in-order.ts:185 (onInput)                         |     – |     0 | medium   |
| D49 | Data loaded shrinks the scrub range even when the debug panel keeps the recording, so the scrubber hides recorded times it could still seek to | site/src/live/guides/in-order.ts:137 (onLoad)                          |     – |     0 | medium   |
| D50 | During playback, assistive technology gets only fragments of the report's text                                                                 | site/src/live/guides/in-order.ts:44 (typed)                            |     – |     0 | medium   |
