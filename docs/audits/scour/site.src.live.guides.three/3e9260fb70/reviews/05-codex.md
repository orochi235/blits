## The report slider snaps back while the debug panel holds its mix
- where: site/src/live/guides/in-order.ts:185 (onInput)
- scenario: Pause the report through the debug panel and drag the report's own slider backward. The hold installed by src/engine/mix/debug/hold.ts queues the host's m.seek until the hold is freed. The immediate refresh reads the unchanged mix and puts the thumb back, while releasing the panel hold later applies the old drag.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: immediate refresh assumes the host seek runs synchronously under a debug hold
- confidence: sure

## The breathing switch reports a temporary blur fade as a user stop
- where: site/src/live/guides/react-stage.tsx:267 (BreatheSwitch)
- scenario: Leave breathing enabled and switch to another window or tab. The loop fades the breathe voice to settle the demo. On its settling frames, breathingIn returns false for that same voice, so the switch changes to Breathe and unmounts Breathe. Focus rises the settled voice and flips the switch back even though the user never toggled it.
- evidence: read
- severity: low
- fix:
- size: design
- cause: temporary focus fade is indistinguishable from the switch's stop
- confidence: sure

## A card can rise again after the pointer left during a focus fade
- where: site/src/live/guides/react-stage.tsx:196 (Card)
- scenario: Hover a card, blur the window, then move off that card while its voice is fading before regaining focus. The leave handler skips the fading voice. The loop's focus restoration rises that same handle, and the drawing path never checks the hit area again, so the card can remain raised with the pointer elsewhere until another interaction reconciles it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pointer leave during settle does not revoke the queued rise
- confidence: sure

## A Three guide redraw can write hover calls into the score it is displaying
- where: site/src/live/guides/three.ts:247 (redraws paint callback)
- scenario: Leave the pointer stationary near an edge of a rotating part. Each draw raycasts the just-rendered geometry and cues, fades, or rises voices as the edge crosses the pointer. The same write path runs on paused redraws and panel seeks whenever the selected time has no later taped call. A redraw can therefore change the score it was asked to display. CLAUDE.md limits the demo frame loop to sync, probe, and draw.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: painting and hover input share a callback that writes to the mix
- confidence: sure

## Leaving the Three canvas can keep a restored hover active during replay
- where: site/src/live/guides/three.ts:168 (leave)
- scenario: Record a glow over a part, leave the canvas later, and seek to a point between those calls. With the scene still replaying that interval, move the pointer off the canvas. The leave handler clears the cursor and pointer but skips fading the restored voice while a future call exists. The part stays lit until the recorded leave, although a pointer move within the canvas at the same replay position would immediately update the hover.
- evidence: read
- severity: low
- fix:
- size: line
- cause: pointer leave uses the passive replay guard while pointer move bypasses it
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
