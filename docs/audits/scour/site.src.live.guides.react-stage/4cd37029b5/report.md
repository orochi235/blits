# site.src.live.guides.react-stage: saturation

Repeated blind reviews of the area `site.src.live.guides.react-stage` (6 files, 976 lines) at the frozen commit
`4cd37029b5`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.06. `skulkr scour report site.src.live.guides.react-stage` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   3 |        5 |   5 |   0 |          – |      – |        – | $0.25 |    $0.05 |     3.5 |
|   2 | codex  |        8 |   3 |        9 |   5 |   4 |       10.6 |    1.6 |    14.8% | $0.34 |    $0.07 |     3.1 |
|   3 | codex  |        6 |   2 |       11 |   7 |   0 |       25.0 |   14.0 |    31.6% | $0.22 |    $0.07 |     2.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       17 |       82.0 |   65.0 |    50.3% |       – |
| all sources | Chao2     |         6 |       17 |        3.0 |   65.0 |    50.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                  | where                                                                  | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------|------:|------:|----------|
| D1  | The React demo goes to sleep before replaying a recorded breathing restart.                             | site/src/live/guides/react-stage.tsx:104 (StageProvider)               |     – |     0 | medium   |
| D2  | A queued redraw can re-enable Data loaded before its announcement lands.                                | site/src/live/guides/in-order.ts:162 (draw)                            |     – |     0 | medium   |
| D3  | Finishing a scrub at its original value can leave the demo clock held.                                  | site/src/live/guides/in-order.ts:190 (demo scrub handlers)             |     – |     0 | medium   |
| D4  | A hovered React card can remain raised while the window is unfocused.                                   | site/src/live/guides/react-stage.tsx:92 (StageProvider settle adapter) |     – |     0 | low      |
| D5  | A stationary pointer at a card's lower edge can repeatedly trigger raises and fades.                    | site/src/live/guides/react-stage.tsx:193 (Card pointer handlers)       |     – |     0 | medium   |
| D6  | The React demo cards cannot be hovered or clicked with a pointer.                                       | site/src/live/guides/react-stage.tsx:191 (Card)                        |     – |     0 | medium   |
| D7  | Scrubbing before Data loaded leaves the action disabled on the earlier timeline                         | site/src/live/guides/in-order.ts:132 (onLoad)                          |     – |     0 | medium   |
| D8  | The in-order scrubber moves while paused but the report stays on the old frame                          | site/src/live/guides/in-order.ts:138 (onInput)                         |     – |     0 | medium   |
| D9  | The in-order demo creates a separate frame-time origin                                                  | site/src/live/guides/in-order.ts:157 (demo frame callback)             |     – |     0 | low      |
| D10 | A seek into an older React card lift reports resting                                                    | site/src/live/guides/react-stage.tsx:118 (Card)                        |     – |     0 | medium   |
| D11 | The initial breathing fade can be skipped on a page that has been open.                                 | site/src/live/guides/react-stage.tsx:163 (Breathe)                     |     – |     0 | medium   |
| D12 | A new onFrame callback can leave a card stuck with its old lift label.                                  | site/src/live/guides/react-stage.tsx:70 (StageProvider)                |     – |     0 | low      |
| D13 | Re-entering a card during its hover fade makes it overshoot the hovered pose.                           | site/src/live/guides/react-stage.tsx:128 (Card)                        |     – |     0 | low      |
| D14 | Seeking across Stop breathing leaves the toggle out of sync with the effect.                            | site/src/live/guides/react-stage.tsx:170 (BreatheSwitch)               |     – |     0 | medium   |
| D15 | The scrubber offers times outside the history the mix still retains.                                    | site/src/live/guides/in-order.ts:180 (demo frame)                      |     – |     0 | medium   |
| D16 | Restarting breathing before its fade ends leaves two breathing voices active.                           | site/src/live/guides/react-stage.tsx:184 (Breathe)                     |     – |     0 | low      |
| D17 | Tracking cleanup leaves the card's transform applied to the element.                                    | site/src/live/guides/react-stage.tsx:83 (StageProvider)                |     – |     0 | low      |
| D18 | Seeking through the panel while paused leaves the previous pose on screen.                              | site/src/live/guides/react-stage.tsx:62 (StageProvider)                |     – |     0 | medium   |
| D19 | The scrubber cannot seek exactly to the latest displayed time                                           | site/src/live/guides/in-order.ts:94 (demo setup)                       |     – |     0 | low      |
| D20 | An interrupted slider gesture can leave the sequence permanently held.                                  | site/src/live/guides/in-order.ts:170 (onRelease registration)          |     – |     0 | medium   |
| D21 | A pending redraw can still draw after teardown.                                                         | site/src/live/guides/redraw.ts:6 (redraws)                             |     – |     0 | low      |
| D22 | Returning to the React demo can restore hover on a card the pointer has already left.                   | site/src/live/guides/react-stage.tsx:156 (Card)                        |     1 |     3 | medium   |
| D23 | Stopping the React guide leaves its readouts in the host.                                               | site/src/live/guides/react.ts:29 (run)                                 |     – |     0 | low      |
| D24 | Stopping the in-order guide leaves its report and inert controls in the host.                           | site/src/live/guides/in-order.ts:103 (demo setup)                      |     – |     0 | low      |
| D25 | A React card can stay raised after seeking back to its old hover.                                       | site/src/live/guides/react-stage.tsx:141 (Card)                        |     – |     0 | medium   |
| D26 | After a new announcement discards the recorded future, the scrubber still offers those discarded times. | site/src/live/guides/in-order.ts:163 (refresh)                         |     – |     0 | low      |
| D27 | A redraw request made after stop can still schedule work.                                               | site/src/live/guides/redraw.ts:6 (redraws)                             |     – |     0 | low      |
| D28 | An out-of-band redraw can make the React stage draw twice in one animation frame.                       | site/src/live/guides/react-stage.tsx:71 (StageProvider)                |     – |     0 | low      |
| D29 | Paused React cards stop redrawing after the first edit.                                                 | site/src/live/guides/react-stage.tsx:71 (StageProvider)                |     – |     0 | medium   |
| D30 | The React guide describes a completion callback that the live card does not use.                        | site/src/live/guides/react-stage.tsx:126 (Card)                        |     – |     0 | low      |
| D31 | A hovered card stays raised when the React demo settles on blur                                         | site/src/live/guides/react-stage.tsx:92 (StageProvider)                |     – |     0 | low      |
| D32 | Drawing a React frame can record a hover fade                                                           | site/src/live/guides/react-stage.tsx:181 (Card)                        |     – |     0 | low      |
| D33 | Raising a card moves its hover hit area out from under the pointer, so the hover can drop or flicker    | site/src/live/guides/react-stage.tsx:193 (Card)                        |     – |     0 | medium   |
| D34 | A mix wake restarts the frame-loop ticker while the demo is hidden or paused                            | site/src/live/guides/frame-loop.ts:83 (run)                            |     – |     0 | medium   |
| D35 | Stopping the frame-loop demo leaves its controls operational                                            | site/src/live/guides/frame-loop.ts:209 (run)                           |     – |     0 | low      |
| D36 | The frame-loop demo animates without honoring the reader's prefers-reduced-motion setting               | site/src/live/guides/frame-loop.ts:64 (run)                            |     – |     0 | medium   |
| D37 | Scrubbing back exposes expired history on the next drag                                                 | site/src/live/guides/scrubbing.ts:88 (frame callback)                  |     – |     0 | high     |
| D38 | The scrubber offers times before the mix was created.                                                   | site/src/live/guides/scrubbing.ts:88 (demo frame callback)             |     – |     0 | high     |
| D39 | Keyboard scrubbing snaps back to the live edge between keystrokes                                       | site/src/live/guides/scrubbing.ts:80 (seek and release handlers)       |     – |     0 | medium   |
| D40 | Scrubbing a paused demo moves the mix without updating the dots                                         | site/src/live/guides/scrubbing.ts:85 (frame callback)                  |     1 |     3 | medium   |
| D41 | Stopping the demo leaves its controls on a reused root                                                  | site/src/live/guides/scrubbing.ts:57 (demo setup)                      |     – |     0 | low      |
| D42 | A hop clicked before the first frame can expire before it appears                                       | site/src/live/guides/scrubbing.ts:64 (dot click handler)               |     – |     0 | low      |
| D43 | An interrupted drag can leave playback held after focus returns                                         | site/src/live/guides/scrubbing.ts:82 (scrubber release listeners)      |     – |     0 | low      |
| D44 | Releasing the scrubber at its starting value can leave playback held.                                   | site/src/live/guides/scrubbing.ts:80 (scrubber listener registration)  |     – |     0 | medium   |
| D45 | Keyboard scrubbing cannot advance through recorded hops.                                                | site/src/live/guides/scrubbing.ts:88 (demo frame callback)             |     2 |     1 | medium   |
| D46 | The frame-loop bar stays stale after a panel seek while paused.                                         | site/src/live/guides/frame-loop.ts:112 (frames.after)                  |     1 |     3 | medium   |
| D47 | Blurring the frame-loop demo after a rewind can erase the recorded future.                              | site/src/live/guides/frame-loop.ts:187 (blur)                          |     1 |     3 | medium   |
| D48 | The frame-loop ticker sleeps before a recorded cue can replay.                                          | site/src/live/guides/frame-loop.ts:96 (ticker member inert getter)     |     1 |     1 | medium   |
| D49 | Selecting Catch up while hidden and paused loses the preceding playing interval.                        | site/src/live/guides/frame-loop.ts:156 (stopped)                       |     2 |     1 | low      |
| D50 | Catch up advances the mix while the paused bar stays at its previous pose.                              | site/src/live/guides/frame-loop.ts:157 (stopped)                       |     2 |     1 | low      |
| D51 | A second touch can release an in-order scrub while the first finger is still dragging.                  | site/src/live/guides/in-order.ts:195 (scrubber pointer handlers)       |     2 |     1 | low      |
| D52 | A second pointer can leave the in-order clock held after the scrubber is released.                      | site/src/live/guides/in-order.ts:196 (scrub pointerdown handler)       |     3 |     1 | low      |
| D53 | Focus settling changes the breathing switch as if the user had stopped breathing.                       | site/src/live/guides/react-stage.tsx:267 (BreatheSwitch)               |     3 |     1 | low      |
