## The registry listing labels one mix's subject with every mix's labeler
- where: site/src/snippets/guides/debugging/inspect.ts:23 (top-level registry inspection)
- scenario: A page has the letter mix and a second mix whose labeler reads fields on its own subject type, such as a nested mesh name. The example passes the letter part to both entries. The second labeler can throw, stopping inspection before later entries are printed. Use each entry's own subjects when printing labels.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/debugging/inspect.ts
- size: line
- cause: foreign subject passed to mix-specific labeler
- confidence: sure

## A failed HTTP response releases the data-loaded cue
- where: site/src/snippets/guides/in-order/sequence.ts:35 (top-level fetch handler)
- scenario: /data.json returns 404 or 500. Fetch resolves, so the badge shines as if the data loaded. The cue should stay pending when the response is unsuccessful.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/in-order/sequence.ts
- size: line
- cause: unchecked HTTP response status
- confidence: sure

## The hand-written frame-loop example omits seek history
- where: site/src/snippets/guides/frame-loop/by-hand.ts:9 (top-level mix construction)
- scenario: Run the example without a registry history default, then attach the panel after the mix is created. The panel cannot scrub the card mix back, although site examples are required to give their mixes history.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/frame-loop/by-hand.ts
- size: line
- cause: missing mix history
- confidence: sure

## The ticker example omits seek history
- where: site/src/snippets/guides/frame-loop/ticker.ts:13 (top-level mix construction)
- scenario: Run the example without a registry history default, then attach the panel after a card animation starts. The card mix cannot scrub back to earlier poses, although site examples are required to give their mixes history.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/frame-loop/ticker.ts
- size: line
- cause: missing mix history
- confidence: sure

## The cue sequence omits seek history
- where: site/src/snippets/guides/in-order/sequence.ts:13 (top-level mix construction)
- scenario: Run the example without a registry history default, then attach the panel once the title and underline have played. The panel cannot rewind the sequence, although site examples are required to give their mixes history.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/in-order/sequence.ts
- size: line
- cause: missing mix history
- confidence: sure

## The debugger's example mix omits seek history
- where: site/src/snippets/guides/debugging/inspect.ts:14 (top-level mix construction)
- scenario: Create the example mix before attaching the panel. Without a registry history default at construction, the panel can list the mix by name but cannot scrub it back, although site examples are required to give their mixes history.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/debugging/inspect.ts
- size: line
- cause: missing mix history
- confidence: sure

## The displayed hand-written loop hides its mix declaration
- where: site/src/snippets/guides/frame-loop/by-hand.ts:11 (listing boundary)
- scenario: Follow the guide's instruction to write the loop by hand in place of the preceding ticker example. The listing uses m but hides its setup, and the shown draw call has no implementation in the preceding ticker listing. As shown, the standalone loop throws unless the reader supplies both the mix and the drawing callback.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/frame-loop/by-hand.ts
- size: function
- cause: listing boundary hides required setup
- confidence: sure

## The ticker example leaves its visibility listener and mix alive on teardown
- where: site/src/snippets/guides/frame-loop/ticker.ts:26 (top-level ticker setup)
- scenario: Mount the example on a route, leave it, and come back. The anonymous visibility listener on document still holds the old mix, whose wake subscription holds the ticker and its draw callback. Even once the old ticker sleeps, the old cards can stay reachable and visibility changes still call into the old mix.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/frame-loop/ticker.ts
- size: function
- cause: document listener and ticker subscriptions have no teardown
- confidence: sure

## The displayed sequence has no mix setup or frame driver
- where: site/src/snippets/guides/in-order/sequence.ts:16 (listing boundary)
- scenario: Copy the site's sequence and supply the patches and DOM elements described by the prose. The displayed code does not declare m. Even if the reader restores the hidden mix declaration, that file never syncs it, so the heading does not progress and title.played stays pending.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/in-order/sequence.ts
- size: function
- cause: hidden mix construction and missing sync driver
- confidence: sure

## Typed lines vanish when their passes finish
- where: site/src/snippets/guides/in-order/sequence.ts:30 (intro span)
- scenario: Drive the snippet with the guide's reveal patch and draw from its reveal value. The title retains its final frame, but the line voices inherit the span's default non-freezing behavior. Each completed line falls back to zero reveal instead of holding its typed text as the live example does.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/in-order/sequence.ts
- size: function
- cause: intro span omits end-frame retention
- confidence: sure

## The underline vanishes at the end of its reveal
- where: site/src/snippets/guides/in-order/sequence.ts:23 (underline cue)
- scenario: Use the guide's finite underline reveal on the heading. It draws after title coast, then returns to the rest pose as its voice leaves, so the heading loses the completed underline that the live example retains.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/in-order/sequence.ts
- size: line
- cause: underline cue omits end-frame retention
- confidence: sure

## The React provider omits seek history
- where: site/src/snippets/guides/react/stage.tsx:40 (StageProvider effect)
- scenario: Mount the provider without a registry history default, then attach the panel after clicking a card. The panel cannot scrub the lift back, although site examples are required to give their mixes history.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/react/stage.tsx
- size: line
- cause: missing mix history
- confidence: sure

## The mesh loop calls the Three renderer without its scene or camera
- where: site/src/snippets/guides/three/meshes.ts:69 (frame)
- scenario: Bind renderer to the Three WebGLRenderer used by the guide. The real renderer takes the scene and camera. The example's zero-argument stand-in hides that mismatch from the checker and calling the real renderer as shown fails on the first frame.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/three/meshes.ts
- size: line
- cause: stand-in renderer signature omits required arguments
- confidence: sure

## Meshes sharing a material cannot glow independently
- where: site/src/snippets/guides/three/meshes.ts:67 (frame)
- scenario: Two meshes reuse one material and only the first is hovered. The second mesh's rest tint overwrites the first mesh's warm tint before rendering, since both writes change the same color. Hovering the last mesh instead tints both. Each mesh needs its own tint state for the subject-scoped cue to show correctly.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/three/meshes.ts
- size: function
- cause: per-subject color written into shared material
- confidence: sure

## Instance motion leaves cached mesh bounds stale
- where: site/src/snippets/guides/three/instanced.ts:50 (frame)
- scenario: A Three InstancedMesh has cached its bounding sphere for frustum culling or raycasting. Subsequent frames translate its instances, but the buffer upload flag does not update the sphere. An instance moving beyond the old bounds can be culled or missed by picking. The example should maintain bounds that cover its animated positions.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/three/instanced.ts
- size: function
- cause: matrix updates omit bounding-volume maintenance
- confidence: likely

## The Three listings run the mesh row and field on separate clocks
- where: site/src/snippets/guides/three/instanced.ts:27 (top-level field mix construction)
- scenario: Combine both listings in the one scene shown in the guide. Each has a private transport and its own frame callback. Holding or seeking the mesh row in the debugger leaves the field playing, although the repository requires a shared transport for several mixes in one demo.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/three/instanced.ts, site/src/snippets/guides/three/meshes.ts
- size: design
- cause: independent transports and frame loops in a shared scene
- confidence: sure

## The mesh mix omits seek history
- where: site/src/snippets/guides/three/meshes.ts:51 (top-level mesh mix construction)
- scenario: Use the mesh listing by itself, without a registry history default, and attach the panel after the bob starts. The mesh mix has no tape to scrub, although site examples are required to give their mixes history.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/three/meshes.ts
- size: line
- cause: missing mix history
- confidence: sure

## The field mix omits seek history
- where: site/src/snippets/guides/three/instanced.ts:27 (top-level field mix construction)
- scenario: Use the field listing by itself, without a registry history default, and attach the panel after the wave starts. The field mix has no tape to scrub, although site examples are required to give their mixes history.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/three/instanced.ts
- size: line
- cause: missing mix history
- confidence: sure

## The mesh animation loop survives removal of the scene
- where: site/src/snippets/guides/three/meshes.ts:70 (frame)
- scenario: Use the listing in a route that disposes its renderer and meshes when the user navigates away. The queued frame still retains and touches the scene, and each successful frame queues another. The example exposes no way to cancel the frame and close its mix during teardown.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/three/meshes.ts
- size: function
- cause: self-scheduling animation frame with no disposal path
- confidence: sure

## The instanced animation loop survives removal of the field
- where: site/src/snippets/guides/three/instanced.ts:51 (frame)
- scenario: Unmount a scene built with this listing. The frame callback keeps the old field, instance arrays, and mix reachable and continues to write the old field's matrices. Each remount adds a second loop for the new field.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/three/instanced.ts
- size: function
- cause: self-scheduling animation frame with no disposal path
- confidence: sure

## Newly enabled instances never join the wave
- where: site/src/snippets/guides/three/instanced.ts:25 (instance list initialization)
- scenario: Allocate an instanced mesh with spare capacity, start the listing with count set below that capacity, then increase count to show more instances. The new indices are absent from the permanent pull list and output buffers, so their matrices never pick up the grid position or wave.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/three/instanced.ts
- size: function
- cause: active instance count captured only at startup
- confidence: sure

## Untracking a React element leaves its animated transform applied
- where: site/src/snippets/guides/react/stage.tsx:66 (StageProvider track cleanup)
- scenario: A component conditionally passes stage.track as its ref while keeping the same DOM node mounted. Detach the ref at the peak of a card lift. Cleanup drops the node and stops frame writes, leaving the last translation and scale inline until another writer changes them.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/react/stage.tsx
- size: function
- cause: ref cleanup omits restoring the inline style
- confidence: sure

## Files read

site/src/snippets/guides/debugging/inspect.ts
site/src/snippets/guides/frame-loop/by-hand.ts
site/src/snippets/guides/frame-loop/ticker.ts
site/src/snippets/guides/in-order/sequence.ts
site/src/snippets/guides/react/card.tsx
site/src/snippets/guides/react/stage.tsx
site/src/snippets/guides/three/instanced.ts
site/src/snippets/guides/three/meshes.ts

<!-- done: 22 findings, files read: 8 -->
