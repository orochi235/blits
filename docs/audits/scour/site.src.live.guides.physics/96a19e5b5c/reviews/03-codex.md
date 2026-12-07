## Fault toggles change patches that are already on the mix's tape
- where: site/src/live/guides/patch-library.ts:132 (recue)
- scenario: Turn on “Change the subject” while the clean flicker is playing, then seek back before the toggle → the restored clean voice can still mutate the subject because its sampler reads the same Set as the new voice. The outgoing voice also starts exhibiting the new fault during its crossfade. Each patch should retain the fault settings it was created with.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: live mutable fault set captured by patch callbacks
- confidence: sure

## The tidy layout uses an extra row when another box fits across
- where: site/src/live/guides/physics-spots.ts:17 (spotsFor)
- scenario: With the demo's 0.3 m half-size and a 4.2 m world (168 px), six boxes fit in 4.1 m including the five gaps. The formula chooses five columns and puts twelve boxes in three rows instead of two.
- evidence: read
- severity: low
- fix:
- size: line
- cause: subtracts the gap from available width instead of adding it
- confidence: sure

## The last tidy row is offset left when it is only partly filled
- where: site/src/live/guides/physics-spots.ts:18 (spotsFor)
- scenario: In a 16 m world all twelve boxes fit in one row, but they start at the left of the space reserved for 22 columns. The only row sits well left of center even though the helper promises centered rows.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: row origin uses capacity instead of occupancy
- confidence: sure

## Rotated boxes spawn overlapping on narrow screens
- where: site/src/live/guides/physics.ts:73 (demo setup)
- scenario: At a 200 px canvas width, the first two same-row centers are 0.6 m apart. The first square is upright and the second is rotated 0.4 rad, so the second square's left corner penetrates the first square at creation. The solver starts by forcing intersecting bodies apart instead of starting from separated boxes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fixed six-column spawn ignores rotated collider extents
- confidence: sure

## Widening the canvas can move boxes off the top of the stage
- where: site/src/live/guides/physics.ts:107 (frame callback)
- scenario: Start with a 320 px canvas, pause while the upper row is near its initial 4.2 m height, and widen the stage to 640 px. On the next draw that row's center is 336 px above the floor of a 260 px canvas, so it disappears. The resize should keep the original world visible.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: vertical scale grows with canvas width despite fixed height
- confidence: sure

## A second Tidy click during the first half of the fade is ignored
- where: site/src/live/guides/physics.ts:91 (Tidy click handler)
- scenario: Double-click Tidy within 50 ms. Both clicks see an eased tidy weight below 0.5 and set the target to 1, so the second click cannot reverse the transition. The toggle should reverse the requested direction even while the blend is in progress.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: toggle reads interpolated weight instead of the current target
- confidence: sure

## The scrubber exposes times older than the mix can seek to
- where: site/src/live/guides/scrubbing.ts:88 (frame callback)
- scenario: Mount the demo several seconds after page load, then drag the thumb to the far left soon after it appears. The minimum is zero (or a time before the first sync), but the mix was born at its first frame timestamp. The input handler passes the unreachable time to seek, which throws. Use the mix's actual horizon to bound the control.
- evidence: read
- severity: high
- fix:
- size: line
- cause: derives slider minimum from a guessed history window
- confidence: sure

## The physics demo stays blank when the browser cannot create a canvas context
- where: site/src/live/guides/physics.ts:47 (Rapier initialization callback)
- scenario: Mount in a browser that refuses a 2D canvas context, for example under graphics resource pressure. If Rapier loads successfully the setup returns silently, leaving an empty canvas and a disabled “Tidy” button. The existing load failure message should cover this failed setup too.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing context shares the cancellation return path
- confidence: sure

## The query state label and lamp disagree after seeking
- where: site/src/live/guides/status-lights.ts:106 (query cache subscriber)
- scenario: Let builds succeed, then seek with the debug panel to a moment when builds was still pending and fetching. The mix restores the fetching lamp while the row still reads “success, idle” from the live cache. The displayed state and lamp should describe the same frame.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the state label updates from live cache events while the lamp plays recorded mix state
- confidence: sure

## The Offline control displays a stale state after real connectivity changes
- where: site/src/live/guides/status-lights.ts:121 (Offline click handler)
- scenario: Start the demo online and disconnect the browser. The next fetch can show as paused while the Offline button still reports aria-pressed=false. The inverse can occur when connectivity returns after the user presses Offline. The button's pressed state should follow the effective online state.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the control reads the global online state only after its own clicks
- confidence: sure

## Leaving the demo can overwrite a real connectivity change
- where: site/src/live/guides/status-lights.ts:124 (teardown callback)
- scenario: Mount online, disconnect the browser, then scroll the demo offscreen without touching Offline. Teardown writes true into the shared online manager using its mount-time snapshot. Other clients now see online while the browser is offline, and a remounted demo can start a fetch instead of pausing it.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: unconditional restoration of a stale global state snapshot
- confidence: sure

## The lamp proximity effect keeps stale positions after a resize
- where: site/src/live/guides/patch-library.ts:119 (pointermove handler)
- scenario: Hold a mouse still over a lamp and change the viewport width with the keyboard or by docking developer tools. The flex layout moves the lamps, but the demo continues to use coordinates from the previous layout until the pointer moves. The lamp glow should follow the new geometry under the stationary pointer.
- evidence: read
- severity: low
- fix:
- size: function
- cause: geometry and pointer coordinates are refreshed only on pointer movement
- confidence: sure

## Files read

site/src/live/guides/debugging.ts
site/src/live/guides/patch-library.ts
site/src/live/guides/physics-spots.ts
site/src/live/guides/physics.ts
site/src/live/guides/scrubbing.ts
site/src/live/guides/status-lights.ts

<!-- done: 12 findings, files read: 6 -->
