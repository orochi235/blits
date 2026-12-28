## A failed data request can suspend the sequence module indefinitely
- where: site/src/snippets/guides/in-order/sequence.ts:64 (fetch rejection handler)
- scenario: `/data.json` returns 404 before the title finishes, or before the intro finishes while its promise is being awaited. The handler closes the ticker, removing the only source of syncs, and `m.close()` only unregisters the debugger entry. The unfinished voice never settles its `played` promise, so the top-level await stalls module evaluation instead of completing the failure path.
- evidence: read
- severity: medium
- size: function
- cause: teardown stops sync without settling the awaited voices
- confidence: sure

## The title's completion marker survives a seek back before completion
- where: site/src/snippets/guides/in-order/sequence.ts:71 (title completion)
- scenario: Let the frozen title finish, then seek back to the middle of its reveal using the history enabled in this listing. `heading.dataset.shown` remains set because it was written once by a promise continuation. The drawn completion state should reflect the current score after a seek.
- evidence: read
- severity: medium
- size: function
- cause: completion state is stored in the DOM outside the score
- confidence: sure

## A lamp draw exception can strand the mount before it returns cleanup
- where: site/src/snippets/guides/patch-library/app.ts:110 (mountLamps)
- scenario: Mount while the document lacks focus and let the caller's draw fail on its initial render, for example because its drawing context is unavailable. The synchronous paint throws after installing window and surface listeners and registering the mix. The caller never receives the cleanup, and the abandoned mount remains subscribed.
- evidence: read
- severity: medium
- size: function
- cause: caller callback runs after acquisition without rollback
- confidence: sure

## Pointer positions recorded during a seek are never applied on resume
- where: site/src/snippets/guides/patch-library/app.ts:31 (aim)
- scenario: Seek back while the pointer is near a lamp, move it away or out of the surface while the tape has a future, and resume without moving it again. The pointer map records the move, but aim skips the host update and is never called on resume or in the frame callback. Once live playback reaches the tape head, a lamp can still glow for the old position until another pointer or scroll event.
- evidence: read
- severity: medium
- size: function
- cause: resume does not reconcile deferred pointer input
- confidence: sure

## The lamp listing runs its effect and its focus tween on separate mix clocks
- where: site/src/snippets/guides/patch-library/app.ts:63 (mountLamps)
- scenario: Run the lamp guide and inspect or seek its animation through the panel. The visible lamp mix is independent of the unlisted focus mix, which keeps syncing on its own clock and controls the lamp gain. CLAUDE.md requires mixes in a demo to share a transport and requires the frame to sync that transport.
- evidence: read
- severity: low
- size: design
- cause: independent focus and effect mix clocks
- confidence: sure

## Resizing the surface leaves the lamp proximity centered on stale coordinates
- where: site/src/snippets/guides/patch-library/app.ts:56 (mountLamps input listeners)
- scenario: Keep the mouse still over the surface while a responsive layout change shifts the surface's left edge, with the pointer still inside it. The render loop keeps using the old surface-relative coordinates. Only pointer and scroll events recompute them, so the wrong lamp stays lit after a resize with neither event.
- evidence: read
- severity: medium
- size: function
- cause: no geometry invalidation on resize
- confidence: sure

## An off-surface captured touch masks another pointer still over the lamps
- where: site/src/snippets/guides/patch-library/app.ts:32 (aim)
- scenario: Put two fingers on the surface and drag the second finger outside while leaving the first in place. Implicit touch capture can keep delivering pointermove to the surface without pointerleave. The last map entry is the outside finger, so aim clears the glow even though an earlier pointer remains inside and should still be eligible.
- evidence: read
- severity: low
- size: function
- cause: pointer recency is applied before the bounds check
- confidence: sure

## The Three.js hover example cues a subject the renderer never reads
- where: site/src/snippets/guides/three/meshes.ts:119 (hover)
- scenario: Wire a raycast hit to the exported hover function. The host has the hit mesh, but the listing keeps its actual Part objects in a private array. Passing a structurally matching Part with the hit mesh typechecks, yet the cue targets that new object's identity while paint probes the private Part, so the hit mesh never glows.
- evidence: read
- severity: medium
- size: function
- cause: the exported API requires a private subject identity
- confidence: sure

## The instanced wave keeps its old delays when the displayed grid reflows
- where: site/src/snippets/guides/three/instanced.ts:32 (makeField)
- scenario: Supply a grid function that lays out indices using the current column count, then change the count and column width to reflow the field. Drawing reads the new grid coordinates, while the wave's stagger callback was already resolved and cached for existing indices. Existing dots still ripple according to their old rows and columns while newly seen dots use their new ones.
- evidence: read
- severity: low
- size: design
- cause: live positions are paired with cached stagger answers
- confidence: sure

## The React and Three.js listings only paint when an animation frame runs
- where: site/src/snippets/guides/react/stage.tsx:49 (StageProvider frame callback)
- scenario: A host pauses animation frames and uses the enabled history to seek either example, such as a controller seeking while its rendering tab is hidden. The mix takes the seek but the DOM transforms or scene remain at the old pose until an animation frame runs. CLAUDE.md calls for separate sync and paint functions so the host can repaint after a seek without advancing the clock.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/three/meshes.ts
- size: function
- cause: paint is embedded in the sync callback
- confidence: sure

## Files read

site/src/snippets/guides/debugging/inspect.ts
site/src/snippets/guides/frame-loop/by-hand.ts
site/src/snippets/guides/frame-loop/ticker.ts
site/src/snippets/guides/in-order/sequence.ts
site/src/snippets/guides/patch-library/app.ts
site/src/snippets/guides/patch-library/glow.ts
site/src/snippets/guides/react/card.tsx
site/src/snippets/guides/react/stage.tsx
site/src/snippets/guides/three/instanced.ts
site/src/snippets/guides/three/meshes.ts

<!-- done: 10 findings, files read: 10 -->
