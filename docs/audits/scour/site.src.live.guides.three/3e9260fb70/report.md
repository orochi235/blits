# site.src.live.guides.three: saturation

Repeated blind reviews of the area `site.src.live.guides.three` (7 files, 951 lines) at the frozen commit
`3e9260fb70`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.12. `skulkr scour report site.src.live.guides.three` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.33 |    $0.07 |     2.7 |
|   2 | codex  |        5 |   3 |        8 |   6 |   2 |       12.5 |    4.5 |    36.0% | $0.25 |    $0.07 |     2.7 |
|   3 | codex  |        4 |   3 |       11 |   9 |   1 |       23.0 |   12.0 |    57.9% | $0.29 |    $0.08 |     3.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       28 |       47.3 |   19.3 |    37.1% |       – |
| all sources | Chao2     |         6 |       28 |        3.0 |   19.3 |    37.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id   | defect                                                                                                  | where                                                                  | first | codex | severity |
|------|---------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------|------:|------:|----------|
| D1   | Scrubbing before Data loaded leaves the action disabled on the earlier timeline                         | site/src/live/guides/in-order.ts:132 (onLoad)                          |     – |     0 | medium   |
| D2   | The in-order scrubber moves while paused but the report stays on the old frame                          | site/src/live/guides/in-order.ts:138 (onInput)                         |     – |     0 | medium   |
| D3   | The in-order demo creates a separate frame-time origin                                                  | site/src/live/guides/in-order.ts:157 (demo frame callback)             |     – |     0 | low      |
| D4   | A seek into an older React card lift reports resting                                                    | site/src/live/guides/react-stage.tsx:118 (Card)                        |     – |     0 | medium   |
| D5   | An animated Three mesh can retain its hover glow after moving away from a stationary pointer            | site/src/live/guides/three.ts:161 (point)                              |     – |     0 | medium   |
| D6   | Three resizes its drawing buffer every frame after the device pixel ratio changes                       | site/src/live/guides/three.ts:258 (demo frame callback)                |     – |     0 | medium   |
| D7   | A failed WebGL initialization leaves the Three guide without a working demo or cleanup                  | site/src/live/guides/three.ts:99 (demo setup)                          |     – |     0 | medium   |
| D8   | The initial breathing fade can be skipped on a page that has been open.                                 | site/src/live/guides/react-stage.tsx:163 (Breathe)                     |     – |     0 | medium   |
| D9   | A new onFrame callback can leave a card stuck with its old lift label.                                  | site/src/live/guides/react-stage.tsx:70 (StageProvider)                |     – |     0 | low      |
| D10  | The resize check can skip initial Three.js sizing.                                                      | site/src/live/guides/three.ts:258 (demo frame callback)                |     – |     0 | medium   |
| D11  | Re-entering a card during its hover fade makes it overshoot the hovered pose.                           | site/src/live/guides/react-stage.tsx:128 (Card)                        |     – |     0 | low      |
| D12  | The panel can raycast through pointer positions outside the canvas.                                     | site/src/live/guides/three.ts:150 (under)                              |     – |     0 | low      |
| D13  | Seeking across Stop breathing leaves the toggle out of sync with the effect.                            | site/src/live/guides/react-stage.tsx:170 (BreatheSwitch)               |     1 |     3 | medium   |
| D14  | Animated instances can move outside the bounds Three.js uses for picking.                               | site/src/live/guides/three.ts:255 (demo frame callback)                |     – |     0 | low      |
| D15  | The scrubber offers times outside the history the mix still retains.                                    | site/src/live/guides/in-order.ts:180 (demo frame)                      |     – |     0 | medium   |
| D16  | Restarting breathing before its fade ends leaves two breathing voices active.                           | site/src/live/guides/react-stage.tsx:184 (Breathe)                     |     – |     0 | low      |
| D17  | Tracking cleanup leaves the card's transform applied to the element.                                    | site/src/live/guides/react-stage.tsx:83 (StageProvider)                |     – |     0 | low      |
| D18  | A Three panel seek can leave glows from the previous state lit.                                         | site/src/live/guides/three.ts:164 (hover)                              |     – |     0 | medium   |
| D19  | A glow can return after the pointer leaves during blur settling.                                        | site/src/live/guides/three.ts:167 (hover)                              |     – |     0 | medium   |
| D20  | Resizing the page while the stage is paused stretches the Three canvas.                                 | site/src/live/guides/three.ts:265 (demo frame)                         |     – |     0 | low      |
| D21  | Seeking through the panel while paused leaves the previous pose on screen.                              | site/src/live/guides/react-stage.tsx:62 (StageProvider)                |     – |     0 | medium   |
| D22  | The scrubber cannot seek exactly to the latest displayed time                                           | site/src/live/guides/in-order.ts:94 (demo setup)                       |     – |     0 | low      |
| D23  | A zero-width canvas installs a degenerate camera projection                                             | site/src/live/guides/three-fit.ts:19 (createFit)                       |     – |     0 | low      |
| D24  | Moving meshes can fork the recorded run immediately after a seek                                        | site/src/live/guides/three.ts:268 (draw frame)                         |     – |     0 | medium   |
| D25  | The first Three frame starts at an arbitrary point in the motion                                        | site/src/live/guides/three.ts:137 (demo setup)                         |     – |     0 | medium   |
| D26  | Stopping one Three scene clears another scene's picking hooks                                           | site/src/live/guides/three.ts:229 (demo teardown)                      |     – |     0 | low      |
| D27  | An interrupted slider gesture can leave the sequence permanently held.                                  | site/src/live/guides/in-order.ts:170 (onRelease registration)          |     – |     0 | medium   |
| D28  | Restarting the Three demo leaves old WebGL contexts alive until browser collection.                     | site/src/live/guides/three.ts:128 (renderer cleanup)                   |     – |     0 | low      |
| D29  | A pending redraw can still draw after teardown.                                                         | site/src/live/guides/redraw.ts:6 (redraws)                             |     – |     0 | low      |
| D30  | A sparse instance list can make one instance read another instance’s pose.                              | site/src/live/guides/three-render.ts:80 (drawThree)                    |     – |     0 | low      |
| D31  | Returning to the React demo can restore hover on a card the pointer has already left.                   | site/src/live/guides/react-stage.tsx:156 (Card)                        |     – |     0 | medium   |
| D32  | Stopping the React guide leaves its readouts in the host.                                               | site/src/live/guides/react.ts:29 (run)                                 |     – |     0 | low      |
| D33  | Stopping the in-order guide leaves its report and inert controls in the host.                           | site/src/live/guides/in-order.ts:103 (demo setup)                      |     – |     0 | low      |
| D34  | A React card can stay raised after seeking back to its old hover.                                       | site/src/live/guides/react-stage.tsx:141 (Card)                        |     – |     0 | medium   |
| D35  | The Three.js guide can retain a historical hover after playback resumes.                                | site/src/live/guides/three.ts:139 (hover seek handling)                |     – |     0 | medium   |
| D36  | After a new announcement discards the recorded future, the scrubber still offers those discarded times. | site/src/live/guides/in-order.ts:163 (refresh)                         |     – |     0 | low      |
| D37  | A redraw request made after stop can still schedule work.                                               | site/src/live/guides/redraw.ts:6 (redraws)                             |     – |     0 | low      |
| D38  | The paused Three canvas fails to update when the device pixel ratio changes.                            | site/src/live/guides/three.ts:249 (demo resize observer)               |     – |     0 | low      |
| D39  | An out-of-band redraw can make the React stage draw twice in one animation frame.                       | site/src/live/guides/react-stage.tsx:71 (StageProvider)                |     – |     0 | low      |
| D40  | Paused React cards stop redrawing after the first edit.                                                 | site/src/live/guides/react-stage.tsx:71 (StageProvider)                |     – |     0 | medium   |
| D41  | A hover glow restored by seeking can escape the fade when the window loses focus.                       | site/src/live/guides/three.ts:177 (window blur handler)                |     – |     0 | medium   |
| D42  | The React guide describes a completion callback that the live card does not use.                        | site/src/live/guides/react-stage.tsx:126 (Card)                        |     – |     0 | low      |
| D43  | Changing a flicker fault rewrites the behavior of previously cued voices                                | site/src/live/guides/patch-library.ts:132 (recue)                      |     – |     0 | medium   |
| D44  | Resizing the lamp stage can leave the wrong lamp glowing                                                | site/src/live/guides/patch-library.ts:119 (pointermove handler)        |     – |     0 | low      |
| D45  | The status demo restores an outdated global online state                                                | site/src/live/guides/status-lights.ts:124 (demo cleanup)               |     – |     0 | medium   |
| D46  | The Offline button can disagree with whether queries can start                                          | site/src/live/guides/status-lights.ts:43 (demo setup)                  |     – |     0 | medium   |
| D47  | Seeking the status lights rewinds the animation without rewinding the query state                       | site/src/live/guides/status-lights.ts:51 (demo setup)                  |     – |     0 | medium   |
| D48  | Server replies are delivered by the status-light animation frame callback.                              | site/src/live/guides/status-lights.ts:132 (demo frame callback)        |     – |     0 | medium   |
| D49  | Scrubbing the glow lamps loses the recorded pointer interaction                                         | site/src/live/guides/patch-library.ts:98 (demo mix options)            |     – |     0 | medium   |
| D50  | Resizing the physics canvas leaves the simulated wall and tidy row at the old width                     | site/src/live/guides/physics.ts:43 (demo setup)                        |     – |     0 | medium   |
| D51  | Tidy places neighboring physics boxes on top of each other in narrow stages                             | site/src/live/guides/physics.ts:76 (tidy cue setup)                    |     – |     0 | medium   |
| D52  | The physics controls accept clicks before the simulation can act.                                       | site/src/live/guides/physics.ts:41 (demo setup)                        |     – |     0 | medium   |
| D53  | Physics history omits the input that controls the tidy crossfade.                                       | site/src/live/guides/physics.ts:51 (demo setup)                        |     – |     0 | medium   |
| D54  | Tidy positions colliders partly inside the floor.                                                       | site/src/live/guides/physics.ts:76 (demo setup)                        |     – |     0 | medium   |
| D55  | Clicking Tidy twice during a transition can issue the same command twice.                               | site/src/live/guides/physics.ts:91 (demo click handler)                |     – |     0 | medium   |
| D56  | Widening the canvas can move boxes above the visible stage.                                             | site/src/live/guides/physics.ts:107 (demo frame callback)              |     – |     0 | medium   |
| D57  | The Offline switch changes connectivity for unrelated query clients.                                    | site/src/live/guides/status-lights.ts:118 (demo)                       |     – |     0 | medium   |
| D58  | A panel seek can stop the frame loop while a reply is pending.                                          | site/src/live/guides/status-lights.ts:130 (demo frame callback)        |     – |     0 | medium   |
| D59  | Incomplete tidy rows are left-aligned in a full row's slots.                                            | site/src/live/guides/physics-spots.ts:18 (spotsFor)                    |     – |     0 | medium   |
| D60  | The fault checker advances the shared state before the live flicker starts.                             | site/src/live/guides/patch-library.ts:133 (recue)                      |     – |     0 | low      |
| D61  | A refused canvas context leaves the physics demo blank without an error message.                        | site/src/live/guides/physics.ts:47 (Rapier setup)                      |     – |     0 | low      |
| D62  | The tidy layout starts an extra row even when another box fits across the current row.                  | site/src/live/guides/physics-spots.ts:17 (spotsFor)                    |     – |     0 | low      |
| D63  | Rotated boxes overlap when they spawn on narrow screens.                                                | site/src/live/guides/physics.ts:73 (demo setup)                        |     – |     0 | medium   |
| D64  | The simulated hidden interval can end with the demo still reporting hidden                              | site/src/live/guides/frame-loop.ts:109 (hide click handler)            |     – |     0 | low      |
| D65  | Window blur stops the frame-loop demo without settling its trip                                         | site/src/live/guides/frame-loop.ts:142 (blur)                          |     – |     0 | medium   |
| D66  | The frame ticker can start while the demo is already paused.                                            | site/src/live/guides/frame-loop.ts:68 (run)                            |     – |     0 | medium   |
| D67  | Catch up advances the trip by hidden time even while the demo is paused.                                | site/src/live/guides/frame-loop.ts:112 (Hide timeout)                  |     – |     0 | medium   |
| D68  | Starting playback on a stage that opened paused skips the opening trip.                                 | site/src/live/guides/frame-loop.ts:194 (run)                           |     – |     0 | medium   |
| D69  | A pointer leave after a rewind can erase recorded Three.js demo history.                                | site/src/live/guides/three.ts:170 (leave)                              |     1 |     1 | medium   |
| D70  | The React demo goes to sleep before replaying a recorded breathing restart.                             | site/src/live/guides/react-stage.tsx:104 (StageProvider)               |     1 |     1 | medium   |
| D71  | Blurring the Three.js demo after a rewind can overwrite its recorded future with focus-settling fades.  | site/src/live/guides/three.ts:276 (demo frame registration)            |     1 |     2 | medium   |
| D72  | A queued redraw can re-enable Data loaded before its announcement lands.                                | site/src/live/guides/in-order.ts:162 (draw)                            |     1 |     1 | medium   |
| D73  | Finishing a scrub at its original value can leave the demo clock held.                                  | site/src/live/guides/in-order.ts:190 (demo scrub handlers)             |     2 |     1 | medium   |
| D74  | A hovered React card can remain raised while the window is unfocused.                                   | site/src/live/guides/react-stage.tsx:92 (StageProvider settle adapter) |     2 |     1 | low      |
| D75  | A stationary pointer at a card's lower edge can repeatedly trigger raises and fades.                    | site/src/live/guides/react-stage.tsx:193 (Card pointer handlers)       |     2 |     1 | medium   |
| D76  | The React demo cards cannot be hovered or clicked with a pointer.                                       | site/src/live/guides/react-stage.tsx:191 (Card)                        |     3 |     1 | medium   |
| D77  | Resizing the paused Three.js demo leaves the hover cursor on the old hit.                               | site/src/live/guides/three.ts:247 (demo setup)                         |     3 |     1 | low      |
| D78  | Returning focus to the Three.js demo loses a stationary hover.                                          | site/src/live/guides/three.ts:177 (window focus handlers)              |     3 |     1 | low      |
| D79  | Scrubbing before Data loaded leaves the action disabled on the earlier timeline                         | site/src/live/guides/in-order.ts:132 (onLoad)                          |     – |     0 | medium   |
| D80  | The in-order scrubber moves while paused but the report stays on the old frame                          | site/src/live/guides/in-order.ts:138 (onInput)                         |     – |     0 | medium   |
| D81  | The in-order demo creates a separate frame-time origin                                                  | site/src/live/guides/in-order.ts:157 (demo frame callback)             |     – |     0 | low      |
| D82  | A seek into an older React card lift reports resting                                                    | site/src/live/guides/react-stage.tsx:118 (Card)                        |     – |     0 | medium   |
| D83  | The initial breathing fade can be skipped on a page that has been open.                                 | site/src/live/guides/react-stage.tsx:163 (Breathe)                     |     – |     0 | medium   |
| D84  | A new onFrame callback can leave a card stuck with its old lift label.                                  | site/src/live/guides/react-stage.tsx:70 (StageProvider)                |     – |     0 | low      |
| D85  | Re-entering a card during its hover fade makes it overshoot the hovered pose.                           | site/src/live/guides/react-stage.tsx:128 (Card)                        |     – |     0 | low      |
| D86  | Seeking across Stop breathing leaves the toggle out of sync with the effect.                            | site/src/live/guides/react-stage.tsx:170 (BreatheSwitch)               |     – |     0 | medium   |
| D87  | The scrubber offers times outside the history the mix still retains.                                    | site/src/live/guides/in-order.ts:180 (demo frame)                      |     – |     0 | medium   |
| D88  | Restarting breathing before its fade ends leaves two breathing voices active.                           | site/src/live/guides/react-stage.tsx:184 (Breathe)                     |     – |     0 | low      |
| D89  | Tracking cleanup leaves the card's transform applied to the element.                                    | site/src/live/guides/react-stage.tsx:83 (StageProvider)                |     – |     0 | low      |
| D90  | Seeking through the panel while paused leaves the previous pose on screen.                              | site/src/live/guides/react-stage.tsx:62 (StageProvider)                |     – |     0 | medium   |
| D91  | The scrubber cannot seek exactly to the latest displayed time                                           | site/src/live/guides/in-order.ts:94 (demo setup)                       |     – |     0 | low      |
| D92  | An interrupted slider gesture can leave the sequence permanently held.                                  | site/src/live/guides/in-order.ts:170 (onRelease registration)          |     – |     0 | medium   |
| D93  | A pending redraw can still draw after teardown.                                                         | site/src/live/guides/redraw.ts:6 (redraws)                             |     – |     0 | low      |
| D94  | Returning to the React demo can restore hover on a card the pointer has already left.                   | site/src/live/guides/react-stage.tsx:156 (Card)                        |     – |     0 | medium   |
| D95  | Stopping the React guide leaves its readouts in the host.                                               | site/src/live/guides/react.ts:29 (run)                                 |     – |     0 | low      |
| D96  | Stopping the in-order guide leaves its report and inert controls in the host.                           | site/src/live/guides/in-order.ts:103 (demo setup)                      |     – |     0 | low      |
| D97  | A React card can stay raised after seeking back to its old hover.                                       | site/src/live/guides/react-stage.tsx:141 (Card)                        |     – |     0 | medium   |
| D98  | After a new announcement discards the recorded future, the scrubber still offers those discarded times. | site/src/live/guides/in-order.ts:163 (refresh)                         |     – |     0 | low      |
| D99  | A redraw request made after stop can still schedule work.                                               | site/src/live/guides/redraw.ts:6 (redraws)                             |     – |     0 | low      |
| D100 | An out-of-band redraw can make the React stage draw twice in one animation frame.                       | site/src/live/guides/react-stage.tsx:71 (StageProvider)                |     – |     0 | low      |
| D101 | Paused React cards stop redrawing after the first edit.                                                 | site/src/live/guides/react-stage.tsx:71 (StageProvider)                |     – |     0 | medium   |
| D102 | The React guide describes a completion callback that the live card does not use.                        | site/src/live/guides/react-stage.tsx:126 (Card)                        |     – |     0 | low      |
| D103 | A hovered card stays raised when the React demo settles on blur                                         | site/src/live/guides/react-stage.tsx:92 (StageProvider)                |     – |     0 | low      |
| D104 | Drawing a React frame can record a hover fade                                                           | site/src/live/guides/react-stage.tsx:181 (Card)                        |     – |     0 | low      |
| D105 | Raising a card moves its hover hit area out from under the pointer, so the hover can drop or flicker    | site/src/live/guides/react-stage.tsx:193 (Card)                        |     – |     0 | medium   |
