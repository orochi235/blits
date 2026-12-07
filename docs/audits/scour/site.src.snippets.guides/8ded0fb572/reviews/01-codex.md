## The registry example passes a single mix's subject to every mix's labeler
- where: site/src/snippets/guides/debugging/inspect.ts:23 (registry loop)
- scenario: A page also has a mix whose labelOf reads a field such as subject.mesh.name. The loop passes the letter Part to that mix and throws instead of listing the remaining mixes.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: foreign subject passed to a per-mix callback
- confidence: sure

## The hand-written frame loop omits the history required for panel scrubbing
- where: site/src/snippets/guides/frame-loop/by-hand.ts:9 (mix setup)
- scenario: A reader runs the example with a card voice and attaches the panel after the mix is made. The mix syncs and draws, but the panel cannot seek backward because the mix did not request history.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing mix history option
- confidence: sure

## The ticker example omits the history required for panel scrubbing
- where: site/src/snippets/guides/frame-loop/ticker.ts:13 (mix setup)
- scenario: A reader runs the example with a card voice and attaches the panel after the mix is made. The card animates, but the panel cannot seek backward because the mix did not request history.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing mix history option
- confidence: sure

## The ticker example leaves its visibility listener and mix alive after teardown
- where: site/src/snippets/guides/frame-loop/ticker.ts:26 (visibilitychange registration)
- scenario: A host mounts the example on a route and mounts it again after navigation. The old anonymous document listener still retains the old mix and rebases it whenever the tab becomes visible. A still-active or looping voice also keeps the old ticker drawing the previous cards.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: no teardown for document listener and ticker registrations
- confidence: sure

## An HTTP error still starts the data-loaded shine
- where: site/src/snippets/guides/in-order/sequence.ts:35 (data fetch continuation)
- scenario: A request for /data.json returns 404 or 500. Fetch fulfills with the error response and the example announces loaded, so the badge shines even though the data did not load. A network rejection is also left unhandled.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unvalidated and unhandled fetch result
- confidence: sure

## The hand-written loop has no way to stop drawing when its host unmounts
- where: site/src/snippets/guides/frame-loop/by-hand.ts:20 (wake registration)
- scenario: A component starts this loop for a looping card voice and unmounts. The pending callback keeps scheduling frames against the old cards. Even if the mix is already asleep, the example discards the wake unsubscribe, so a later cue can restart the old loop.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: discarded frame and wake teardown
- confidence: sure

## The sequence awaits completion without driving its mix
- where: site/src/snippets/guides/in-order/sequence.ts:38 (completion awaits)
- scenario: A reader installs the patches and elements and runs the sequence. The new mix is never synced, so the title does not play and the first await never resolves. The displayed listing also strips its mix construction at the cut marker, leaving no visible setup for the clock.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: missing mix driver and hidden mix setup
- confidence: sure

## Completed lines and underline disappear as their voices finish
- where: site/src/snippets/guides/in-order/sequence.ts:31 (line cues)
- scenario: With a frame loop driving the sequence, the first line reaches the end of its typing pass. Its finite voice then stops contributing reveal, so a renderer using the reveal channel hides the completed line as the next one starts. The underline likewise drops out after its pass. Both should retain their completed poses as the title does.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: line and underline cues have no after-freeze
- confidence: sure

## The ordered-effects mix cannot be scrubbed as shown
- where: site/src/snippets/guides/in-order/sequence.ts:13 (mix setup)
- scenario: A reader drives this mix and adds the guide's scrubber or attaches the panel after construction. Seeking backward through the typing sequence requires a history tape, which this mix does not configure.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing mix history option
- confidence: sure

## The React stage omits the history required for panel scrubbing
- where: site/src/snippets/guides/react/stage.tsx:40 (StageProvider)
- scenario: A reader clicks a card, then attaches the panel to inspect the finished lift. The provider's mix has no tape, so the panel cannot seek back into the lift.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing mix history option
- confidence: sure

## Untracking a React element leaves its last animated transform applied
- where: site/src/snippets/guides/react/stage.tsx:66 (track cleanup)
- scenario: A consumer conditionally removes the tracking ref from a still-mounted button midway through a lift. Cleanup stops probing the element and drops its state, but the button keeps its translated and scaled inline transform indefinitely.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: ref cleanup drops state without restoring the DOM write
- confidence: sure

## The instancing example stops animating newly enabled instances
- where: site/src/snippets/guides/three/instanced.ts:25 (instance index setup)
- scenario: A field allocated with spare capacity starts with count 20 and later raises it to 30. The new ten slots are rendered by three.js, but the fixed subject and output arrays never write their grid positions or wave offsets.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: active instance count captured once
- confidence: sure

## Animated instance matrices can leave three.js culling bounds stale
- where: site/src/snippets/guides/three/instanced.ts:50 (frame)
- scenario: Three.js caches the field's bounding sphere, then the wave lifts edge instances beyond that sphere. Near the top of the view, those instances can still be visible when the cached sphere is outside the frustum. Updating the GPU matrix attribute does not invalidate the cached sphere, so the field can disappear early.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: instance transforms updated without updating or padding bounds
- confidence: likely

## Hover tint writes fight when meshes share a material
- where: site/src/snippets/guides/three/meshes.ts:67 (frame)
- scenario: Two meshes share a material, and the pointer hovers over the first. Its warm tint is written, then the second mesh writes the base color to the same material before rendering. Hovering the second instead tints both meshes. The effect is meant to reach only the hovered part.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: per-subject color written into a shared material
- confidence: sure

## The mesh example keeps its render loop after scene teardown
- where: site/src/snippets/guides/three/meshes.ts:70 (frame)
- scenario: A host unmounts the scene and disposes its renderer. The example retains the scene and renderer through an uncancellable animation callback and continues to probe and render every frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame requests have no teardown
- confidence: sure

## The instancing example keeps writing the field after scene teardown
- where: site/src/snippets/guides/three/instanced.ts:51 (frame)
- scenario: A host removes the field and disposes its scene. The example continues syncing and updating the removed field every frame and retains its instance buffers.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame requests have no teardown
- confidence: sure

## The mesh example omits the history required for panel scrubbing
- where: site/src/snippets/guides/three/meshes.ts:51 (mix setup)
- scenario: A reader starts the mesh scene, then attaches the panel and tries to seek back through a spin or hover. The mix has no tape so playback cannot move back.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing mix history option
- confidence: sure

## The instancing example omits the history required for panel scrubbing
- where: site/src/snippets/guides/three/instanced.ts:27 (mix setup)
- scenario: A reader starts the wave, then attaches the panel and tries to seek backward. The field mix has no tape so playback cannot move back.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing mix history option
- confidence: sure

## The displayed hand-written loop uses a mix it never defines
- where: site/src/snippets/guides/frame-loop/by-hand.ts:11 (listing cut marker)
- scenario: A reader copies the hand-written alternative and supplies draw. The listing starts at the frame variable and immediately calls m.onWake, while the mix declaration sits above the cut and is omitted. The example throws unless the reader supplies the missing mix too.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: mix construction placed in the listing's hidden preamble
- confidence: sure

## The mesh listing calls the three.js renderer without its scene and camera
- where: site/src/snippets/guides/three/meshes.ts:69 (frame)
- scenario: A reader uses their WebGLRenderer as the renderer shown in the listing. Its render method needs the scene and camera, while the snippet's mock declaration accepts zero arguments. The real renderer cannot be substituted as shown and will not draw the scene from that call.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: placeholder renderer signature hides required arguments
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

<!-- done: 20 findings, files read: 8 -->
