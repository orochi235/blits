## A failed data request leaves the sequence suspended on playback
- where: site/src/snippets/guides/in-order/sequence.ts:64 (fetch rejection handler)
- scenario: /data.json returns 404 before the title completes → the handler stops the only ticker and unregisters the mix, but close only unregisters it and leaves the voices and their promises intact. The module's top-level await on title.played never finishes, so an importer waiting for the module also hangs. The failure path should let the module finish or reject.
- evidence: read
- severity: medium
- size: function
- cause: playback stopped without settling awaited handles
- confidence: sure

## The hand-written loop can consume a setup cue before its first draw
- where: site/src/snippets/guides/frame-loop/by-hand.ts:30 (tick)
- scenario: Add a finite entrance cue in setup after constructing the mix, as in the guide's ticker version, on a page that has already been open a few seconds → the unsynced mix starts the cue at time zero and the first animation frame can land after the entrance is over. The loop should establish its host timestamp before setup cues.
- evidence: read
- severity: medium
- size: line
- cause: first sync deferred until the first frame
- confidence: sure

## The lamp app runs its focus animation on a second transport
- where: site/src/snippets/guides/patch-library/app.ts:63 (mountLamps)
- scenario: Mount the lamps and blur the window → the `lamps focus` mix advances on its own clock while `lamps` advances on another, and the frame copies one mix's pose into the other's gain before syncing it. The repository requires a shared transport for mixes in one demo and distinct sync and paint, so this listing teaches a clock setup that bypasses the demo contract.
- evidence: read
- severity: medium
- size: design
- cause: independent transport for gain animation
- confidence: sure

## The lamp pointer stays stale after recorded playback catches up
- where: site/src/snippets/guides/patch-library/app.ts:31 (aim)
- scenario: Seek back, move the pointer to another lamp while future calls are on the tape, then let playback reach the present and keep the pointer still → the map contains the new position but aim returned before publishing it and no frame reconciles it when the tape runs out. The old recorded lamp stays lit until a later pointer or scroll event.
- evidence: read
- severity: medium
- size: function
- cause: no live pointer reconciliation at end of replay
- confidence: sure

## The heading keeps its completed marker when the sequence is rewound
- where: site/src/snippets/guides/in-order/sequence.ts:71 (title playback completion)
- scenario: Let the title finish and seek back to the start in the debug panel → the pose returns to the typing state but the heading still has data-shown because a one-shot promise set it with no corresponding removal. The marker should reflect the playback state at the sought pose.
- evidence: read
- severity: medium
- size: function
- cause: view state latched by a completion promise
- confidence: sure

## The lamp pointer uses stale coordinates after the surface moves on resize
- where: site/src/snippets/guides/patch-library/app.ts:61 (mountLamps input registration)
- scenario: Leave the mouse over a lamp in a centered surface and resize the browser so the surface shifts while the pointer stays inside it → no pointermove, pointerleave, or scroll is needed, so the old client-to-surface offset remains in host.pointer. The proximity patch should use the pointer relative to the new surface bounds.
- evidence: read
- severity: medium
- size: function
- cause: layout changes do not invalidate the pointer position
- confidence: sure

## A Three.js hit cannot reach the subject used by the hover effect
- where: site/src/snippets/guides/three/meshes.ts:119 (hover)
- scenario: A host raycast returns one of the input meshes. It can construct a Part with that mesh and the corresponding fields and pass it to hover, which typechecks, but the cue targets that new object while frame probes the private wrapper from parts. The mesh never glows. The exported entry point should resolve the mesh to the same subject object that frame reads.
- evidence: read
- severity: medium
- size: function
- cause: hover requires an inaccessible subject identity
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

<!-- done: 7 findings, files read: 10 -->
