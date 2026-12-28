## The DOM starter bypasses the demo input path
- where: site/src/live/start-dom.ts:56 (run)
- scenario: Click a dot in the Getting Started DOM example. The example registers a raw click listener and cues directly, so the listing teaches a path that bypasses the required Demo.on input handling and its immediate paint for a held demo.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: raw event registration
- confidence: sure

## Resuming a held demo while the window is blurred skips its settle
- where: site/src/live/loop.ts:171 (loop)
- scenario: Pause an example with the Live control, blur the window, then resume programmatically while it is still blurred. In both transitions going() stays false, so the blur settle never starts and the example remains at full gain until focus returns. The same transition leaves a partly faded gain stranded if the example is held during the fade and released before focus returns.
- evidence: read
- severity: low
- fix:
- size: function
- cause: settle transitions depend on the combined running flag
- confidence: sure

## A paused demo can stop its focus recovery after one frame
- where: site/src/live/loop.ts:160 (loop)
- scenario: Pause Threshold Wipe with its playback button, let a window blur fade it fully to rest, and focus the window again. The rising gain changes on the first frame, but sync can consume that change and leave the rate-zero transport inert. The loop then sleeps with the ramp unfinished and the rendering still dim until a later wake.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: sleep checks ignore the active rise
- confidence: sure

## The canvas halo uses stale pointer coordinates after resize
- where: site/src/live/start/field.ts:41 (field)
- scenario: Park the pointer over a dot away from the left edge and widen the Getting Started canvas while the pointer stays inside. Drawing uses the new width, but the pointer remains normalized against the old rectangle until a pointer or scroll event. The enlarged halo moves sideways with the grid instead of staying under the pointer.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pointer projection invalidation omits resize
- confidence: sure

## The canvas starter registers pointer input outside the demo input path
- where: site/src/live/start-canvas.ts:30 (demo setup)
- scenario: Move the pointer over the Getting Started canvas. The signal is touched through field's private listener path, so input in the published example bypasses Demo.on and its input repaint behavior. During a held demo the change relies on the mix wake and a later frame.
- evidence: read
- severity: low
- fix: site/src/live/start/field.ts
- size: function
- cause: private pointer subscription
- confidence: sure

## Undoing the fake clock also restores unrelated spies
- where: site/src/live/test-clock.ts:29 (fakeClock)
- scenario: A live-demo test keeps a canvas getContext spy or an error spy installed across a fake-clock session, then continues testing after undo. Restoring the clock also restores every Vitest spy, so the test's next canvas creation or error report calls the original implementation.
- evidence: read
- severity: low
- fix:
- size: line
- cause: global spy restoration
- confidence: sure

## Playback buttons accept duplicate pause commands while the debugger holds the clock
- where: site/src/live/play.ts:41 (toggle)
- scenario: Hold the running Light Board demo in the debug panel and click its playback button twice. The debugger queues rate writes until release, so the first click leaves the rate and Pause label unchanged. The second click reads the same running rate and queues another pause. Releasing the hold leaves playback paused after two toggles.
- evidence: read
- severity: medium
- fix: site/src/live/examples/light-board.ts, site/src/live/examples/stack-order.ts, site/src/live/examples/white-balance.ts
- size: design
- cause: toggle reads the applied rate while writes are deferred
- confidence: sure

## Files read

site/src/live/handoff.ts
site/src/live/loop.ts
site/src/live/play.ts
site/src/live/settle.ts
site/src/live/start-canvas.ts
site/src/live/start-dom.ts
site/src/live/start/field.ts
site/src/live/start/row.ts
site/src/live/test-clock.ts

<!-- done: 7 findings, files read: 9 -->
