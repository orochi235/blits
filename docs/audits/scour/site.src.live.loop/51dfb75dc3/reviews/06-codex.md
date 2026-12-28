## The starter DOM demo bypasses the demo input wrapper
- where: site/src/live/start-dom.ts:56 (run)
- scenario: The Getting Started listing installs its click listener directly on the root. An ordinary dot click therefore bypasses the input and repaint path the repository requires demos and examples to demonstrate through `d.on`.
- evidence: read
- severity: low
- fix:
- size: function
- cause: manually registered demo input
- confidence: sure

## The starter canvas demo bypasses the demo input wrapper
- where: site/src/live/start/field.ts:68 (field)
- scenario: Moving a pointer over the Getting Started canvas or scrolling the page changes the demo's pointer signal through listeners attached directly to the canvas and window. This bypasses the required `d.on` input path and its repaint after input, including while the live stage is paused.
- evidence: read
- severity: low
- fix: site/src/live/start-canvas.ts
- size: function
- cause: manually registered demo input
- confidence: sure

## Resizing leaves the canvas swell at the old pointer position
- where: site/src/live/start/field.ts:88 (clear)
- scenario: With the pointer over a dot, resize the window or dock DevTools so the canvas width changes while the pointer stays still. The next frame draws dots at their new positions but the swell still uses pointer coordinates normalized against the old rectangle until a pointer or scroll event runs `place`.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pointer projection and draw geometry update on different events
- confidence: sure

## A demo opened in an unfocused window freezes at full gain
- where: site/src/live/loop.ts:164 (loop)
- scenario: Load a live example such as Getting Started in a visible, unfocused browser window. The setup fallback paints once, leaves the mix at full gain, and requests no further frames. The mix should settle to rest before the blur pause. The fall is only started by a transition from going to away, which never occurs on this startup path.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: initial blur bypasses the focus settle
- confidence: sure

## Handoff applies the first subject's outgoing weight to every subject
- where: site/src/live/handoff.ts:19 (handoff)
- scenario: Hand off a voice weighted per dot by the starter canvas's proximity signal, with the first dot far from the pointer and a later dot directly under it. Sampling only the first dot gives weight zero and discards the voice, so the later dot loses its full outgoing contribution immediately. The same inputs in the opposite subject order instead give every dot the first dot's full weight.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: one subject's weight stands in for a per-subject contribution
- confidence: sure

## Blurring a sleeping loop advances the clock through its idle gap
- where: site/src/live/loop.ts:175 (change)
- scenario: Leave a demo on an inert pose for several seconds and then change window focus. The blur path clears `asleep` and requests a settle frame without rebasing. The sync on that frame advances the mix through the entire sleep gap. A history-enabled demo then shows a jump on its time controls and can lose the history the reader was about to inspect.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the blur path resumes a sleeping clock outside the wake path
- confidence: sure

## Pausing before the first frame can leave a blank demo
- where: site/src/live/loop.ts:180 (change)
- scenario: Press the Live stage's Pause button after an example mounts and before its queued first frame runs. The hold handler cancels that frame and never replaces it. With the canvas starter this leaves the canvas blank until Play, whereas starting with the hold already set paints the setup pose.
- evidence: read
- severity: low
- fix:
- size: function
- cause: a hold cancels the initial draw without scheduling the held setup draw
- confidence: sure

## A debugger-held timeline still submits seeks from input events
- where: site/src/live/play.ts:129 (timeline)
- scenario: While the sequence demo's debug panel holds its mix, dispatch the range input event with a different value, as the demo's tests do to drive the slider. The listener calls `mix.seek` even though `locked()` reports true and the timeline contract says to defer seeks until release. This also leaves the handler relying on a previous paint to disable the control.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the input handler omits the debugger hold check
- confidence: sure

## Undoing the fake clock restores unrelated spies
- where: site/src/live/test-clock.ts:29 (fakeClock)
- scenario: A starter-demo test wraps canvas or console methods with Vitest spies and uses the fake clock for only part of the test. Calling the clock undo restores every spy, so later draws or error reports escape the test's still-needed stubs. The helper's undo should restore the clock fixtures and its own focus spy.
- evidence: read
- severity: low
- fix:
- size: line
- cause: clock cleanup calls Vitest's global spy restoration
- confidence: sure

## Focus recovery can stop after the first step of the rise
- where: site/src/live/loop.ts:160 (tick)
- scenario: Let the In Order guide reach its frozen final pose, then blur long enough for its gain to reach zero. On focus the loop requests a rise frame, but once sync consumes the gain write the frozen mix can still report inert. The loop sleeps with the gain at the first frame's value and never finishes bringing the pose back without another wake. The pending host-side rise needs frames even when the mix itself is inert.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: sleep check ignores an unfinished rise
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

<!-- done: 10 findings, files read: 9 -->
