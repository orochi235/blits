## A frame drawing the Three scene records hover edits in the transport history
- where: site/src/live/guides/three.ts:250 (Three demo redraw)
- scenario: Leave the pointer still over the edge of a rotating mesh. As the silhouette moves under or away from the pointer, the redraw calls hover, which cues, rises, or fades voices and records host calls during painting. A resize or wake-triggered redraw can also do this while the stage is held. CLAUDE.md requires frame loops to sync, probe, and draw, and this callback changes the score.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: drawing dispatches hover cues
- confidence: sure

## Focusing a rewound demo can discard the panel's recorded future
- where: site/src/live/guides/react-stage.tsx:89 (StageProvider)
- scenario: With breathing running at the live edge, blur the window so the loop fades it. From the DevTools panel, hold the mix, seek to before the blur, and free the debug hold before refocusing the page. The settle callback checks for future calls when starting the settle, but loop's focus handler later rises the cached handles unconditionally. The restored breathing handle still exists, so Handle.rise records a call and forks the tape even if the restored voice is already live. The same sequence with the Three guide's bob or wave loses recorded calls on its shared transport.
- evidence: read
- severity: medium
- fix: site/src/live/guides/three.ts, site/src/live/loop.ts
- size: design
- cause: focus rise bypasses the history guard
- confidence: sure

## Three hover exits take different actions depending on the pointer's path across the canvas
- where: site/src/live/guides/three.ts:168 (leave)
- scenario: Pause and rewind to a visible mesh glow while the tape still contains the original leave. Move the pointer directly out of the canvas. The real pointerleave only clears the cursor class because leave uses hover's default history guard, so the restored glow stays live. Moving into empty space inside the canvas first takes the pointermove path, which fades the same restored glow and branches the tape. Both are user-driven exits from the mesh.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pointerleave and pointermove apply different edit guards
- confidence: sure

## Drawing a subset of instances leaves other slots visible at their old transforms
- where: site/src/live/guides/three-render.ts:82 (drawThree)
- scenario: Use the four-slot field with instances [3] or [3, 1] exercised by three-render.test.ts. The loop changes the listed slots but still renders all four. The untouched slots retain their initial identity matrices and produce extra geometry at the field origin. If the field already had matrices for those slots, it draws them at those old positions instead. The bounds and raycaster also include those slots.
- evidence: read
- severity: low
- fix:
- size: function
- cause: selected instance IDs do not control which slots are rendered
- confidence: sure

## Files read

site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts
site/src/live/guides/three-fit.ts
site/src/live/guides/three-render.ts
site/src/live/guides/three.ts
<!-- done: 4 findings, files read: 7 -->
