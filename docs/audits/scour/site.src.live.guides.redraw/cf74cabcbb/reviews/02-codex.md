## The breathing switch goes out of sync when playback crosses a recorded toggle
- where: site/src/live/guides/react-stage.tsx:214 (BreatheSwitch)
- scenario: Stop breathing, seek to before the stop, then let playback cross the recorded stop → the mix replays the fade through sync but the button still says “Stop breathing”; the next click changes the button without starting breathing again.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: switch reconciles only on explicit seeks
- confidence: sure

## Refocusing can restore a hover raise after the pointer left the card
- where: site/src/live/guides/react-stage.tsx:156 (Card)
- scenario: Hover a card, switch to another window, and leave the card while the focus-loss fade is in progress → pointer leave skips the already-fading voice, and loop focus restoration rises it even though the pointer is elsewhere.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: focus settling and pointer exit share a fade with conflicting lifetimes
- confidence: sure

## A stopped redraw can still schedule work
- where: site/src/live/guides/redraw.ts:6 (redraws)
- scenario: Retain the returned request callback, stop the redraw subscription with no frame pending, then invoke the callback → it schedules draw after teardown. Stopping should disable the public request callback as well as the clock subscriptions.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: request has no stopped-state guard
- confidence: sure

## Seeking to a recorded hover can leave a mesh glowing indefinitely
- where: site/src/live/guides/three.ts:140 (hover)
- scenario: Hover a mesh, move the pointer to the debug panel, seek to a frame when the mesh was glowing, and resume from there → hover remains stale until another canvas pointer event. If the old leave was outside the replayed history or the user branches from that point, the restored glow never fades despite the pointer being outside the canvas. Resuming should reconcile the restored glow with current input.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: seek suppression has no resume path
- confidence: likely

## The Three demo cues and fades voices from its animation frame
- where: site/src/live/guides/three.ts:270 (demo frame callback)
- scenario: Leave the pointer stationary where a spinning mesh changes the ray hit → the frame callback calls hover, which cues, fades, or rises voices while drawing. CLAUDE.md limits demo frames to sync, probe, and draw.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: pointer interaction is evaluated by the render loop
- confidence: sure

## A paused Three canvas misses changes in device pixel ratio
- where: site/src/live/guides/three.ts:249 (demo resize observer)
- scenario: Pause the demo and move its window to a monitor with a different pixel density while preserving its CSS size → the content-box observer does not fire and no regular frame calls fit, leaving the backing buffer at the old resolution until another redraw trigger.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: resize invalidation observes only CSS size
- confidence: sure

## The Three renderer reads the wrong poses for reordered or sparse instance lists
- where: site/src/live/guides/three-render.ts:82 (drawThree)
- scenario: Pass instance IDs [3, 1] with different poses → pull writes the pose for instance 3 into slot 0, but the renderer looks for it in slot 3 and uses the fallback offsets and scale. The matrix destination should still use the instance ID, while pose lookup should use the list position.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: instance IDs are used as pull column positions
- confidence: sure

## An out-of-band redraw can draw twice in one animation frame
- where: site/src/live/guides/react-stage.tsx:71 (StageProvider)
- scenario: Click a card while the breathing loop is already running → the cue's wake notification queues redraw alongside the regular frame. Both callbacks draw in the same browser frame and increment “frames drawn” twice. In Three, a resize during playback likewise queues an extra full scene render.
- evidence: read
- severity: low
- fix: site/src/live/guides/redraw.ts, site/src/live/guides/in-order.ts, site/src/live/guides/three.ts
- size: design
- cause: wake and resize callbacks schedule draws independently of the regular frame
- confidence: sure

## Files read

site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts
site/src/live/guides/three-fit.ts
site/src/live/guides/three-render.ts
site/src/live/guides/three.ts

<!-- done: 8 findings, files read: 7 -->
