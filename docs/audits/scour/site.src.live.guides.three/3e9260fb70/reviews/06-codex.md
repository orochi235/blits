## The report scrubber queues moves instead of scrubbing during a debug-panel hold
- where: site/src/live/guides/in-order.ts:185 (onInput)
- scenario: Pause the report mix in the debug panel and drag the report's own slider backward. The hold defers host calls to `mix.seek` until it is freed. The immediate refresh reads the old pose and puts the slider back at the old time. Releasing the panel hold later runs the queued seeks and can jump the report backward after the interaction has ended.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the local scrubber and debug panel issue seeks through different control paths
- confidence: sure

## Stopping the breathing voice on focus loss changes the React switch's setting
- where: site/src/live/guides/react-stage.tsx:267 (BreatheSwitch)
- scenario: Leave breathing enabled and switch browser tabs or windows. The loop temporarily fades voices to rest on blur. The next draw sees the breathing voice fading, sets the switch to Breathe, and unmounts its component even though the user did not disable breathing. When focus returns, the loop rises the same voice and the switch flips back after a draw. The switch should retain the user's setting through automatic focus settling.
- evidence: read
- severity: low
- fix:
- size: design
- cause: temporary settling and an explicit stop have the same switch state
- confidence: sure

## The Three guide cues and fades voices from the draw loop
- where: site/src/live/guides/three.ts:247 (redraw callback)
- scenario: Leave the pointer stationary near a bobbing mesh's edge. As the mesh crosses the pointer, the draw callback calls `hover()`, which cues or fades a voice after rendering, so merely drawing can edit and record the score. The same paint callback runs on resize and seek redraws. CLAUDE.md requires demo frames to sync, probe, and draw, with voice control outside the rendering path.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: draw callback owns hover input reconciliation
- confidence: sure

## Data loaded shrinks the scrub range even when the debug panel preserves the recording
- where: site/src/live/guides/in-order.ts:137 (onLoad)
- scenario: Press Data loaded once, use the debug panel to hold and seek before that press, then press Data loaded in the demo again. The held tape suppresses recording host calls behind its existing future. The handler still resets the slider maximum as though the new announcement replaced that future, so the report hides part of the recording that the panel can still step or seek through.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: scrubber endpoint assumes an announcement always branches the tape
- confidence: sure

## Meshes can snap around as the spin settles on blur
- where: site/src/live/guides/three.ts:42 (spin)
- scenario: Switch focus roughly 200 ms before the four-second spin reaches its half turn. The focus settle fades the still-running spin over 400 ms. At half weight just before the half turn, quaternion weighting yields about +90 degrees. Just after the half turn it takes the other short arc from identity and yields about -90 degrees. The mesh jumps nearly half a revolution during what should be a continuous settle.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: fading a full-turn quaternion through the short-arc branch cut
- confidence: sure

## Files read

site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts
site/src/live/guides/three-fit.ts
site/src/live/guides/three-render.ts
site/src/live/guides/three.ts

<!-- done: 5 findings, files read: 7 -->
