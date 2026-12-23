## A pending rebuild hold overrides an explicit mix selection
- where: packages/panel/src/agent.ts:409 (adopt)
- scenario: Close a held named mix, select another mix before the next frame, then recreate the original named mix. The queued adoption switches back to the rebuilt mix and can free the hold just taken on the explicitly selected mix.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: explicit selection leaves pending adoption active
- confidence: sure

## Releasing a hold during a rebuild still pauses the replacement
- where: packages/panel/src/agent.ts:349 (send)
- scenario: After the held mix closes, create its same-name replacement and send hold off before the adoption microtask runs. The command sees no current hold to free, then the microtask acquires one and restores the old rate despite the release.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: release clears the handle but leaves pending adoption
- confidence: sure

## An unmount during page picking can install a watcher after disposal
- where: packages/panel/src/agent.ts:332 (page picking hooks)
- scenario: Arm picking with two mixes and click a subject in the other mix. A subscriber disposes the agent in response to the disarmed event. The click handler still invokes the picked hook, which calls pickMix and installs a watch after dispose has already cleared the old one. A subsequent dispose returns immediately.
- evidence: read
- severity: medium
- fix: packages/panel/src/picking.ts
- size: function
- cause: click completion continues after synchronous teardown
- confidence: sure

## Reentrant subscribers can leave another subscriber with an inverted circles state
- where: packages/panel/src/agent.ts:96 (emit)
- scenario: Use the synchronous reply sequence exercised by packages/panel/test/wire.test.ts directly against agent. Subscriber A sends circles off when it sees circles on. Subscriber B receives off in the nested broadcast and then on from the outer broadcast, leaving its last state on with the overlay already cleared.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: nested broadcasts interleave delivery
- confidence: sure

## A subscriber error skips registry cleanup for the selected mix
- where: packages/panel/src/agent.ts:448 (offRegistry)
- scenario: A subscriber throws on the mixes update when the selected mix closes, as a disconnected transport callback can. The registry catches the error outside this listener, so the gone handler never clears the old selection or transfers the hold to a surviving mix. A later registry change cannot auto-select because curId still names the closed mix.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: external notification precedes internal close handling
- confidence: sure

## Perspective screen mappings draw a circle in the wrong place and shape
- where: packages/panel/src/circles.ts:47 (Circles.draw)
- scenario: Supply the documented screen callback for a tilted scene plane under a perspective camera. Opposite edges of a world-space circle project to different distances from the projected center. The overlay uses a symmetric ellipse centered on that projected center, so it misses one edge even though the callback gives the correct screen coordinates.
- evidence: read
- severity: low
- fix:
- size: design
- cause: unrestricted point mapping is rendered as an affine transform
- confidence: sure

## Keyboard activation can pick an unrelated scene subject at the viewport origin
- where: packages/panel/src/picking.ts:114 (onClick)
- scenario: With picking armed, press Enter on a focused page button. The keyboard-generated click has no pointer location and reports zero coordinates. The custom scene picker can return a subject at the viewport origin before the button's event path is considered, and the button's activation is canceled.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: every click is treated as a pointer hit
- confidence: sure

## Circle overlays drift when the viewport moves without a mix frame
- where: packages/panel/src/agent.ts:208 (drawCircles)
- scenario: Show circles over a scrollable canvas whose screen callback uses getBoundingClientRect, pause the demo by stopping sync, and scroll the page. The circles are fixed to the viewport and keep the old screen coordinates while the canvas moves. The mapping is only read again on a mix frame or another panel command that draws circles.
- evidence: read
- severity: medium
- fix: packages/panel/src/circles.ts
- size: function
- cause: screen mapping refresh depends on mix frames
- confidence: sure

## A synchronous subscribe callback keeps receiving snapshots after disposal
- where: packages/panel/src/agent.ts:512 (subscribe)
- scenario: A subscriber disposes the agent when the initial mixes snapshot arrives, for example when it determines that the panel should close. Dispose clears the subscriber set, but the initial snapshot calls the same callback directly for every remaining event after teardown.
- evidence: read
- severity: low
- fix:
- size: function
- cause: initial snapshot bypasses subscription liveness
- confidence: sure

## Files read

packages/panel/src/agent.ts
packages/panel/src/circles.ts
packages/panel/src/offer.ts
packages/panel/src/outline.ts
packages/panel/src/picking.ts

<!-- done: 9 findings, files read: 5 -->
