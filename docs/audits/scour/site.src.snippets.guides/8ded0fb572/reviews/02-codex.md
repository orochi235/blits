## The watch listing passes a letter to unrelated mixes' subject labelers
- where: site/src/snippets/guides/debugging/inspect.ts:23 (watched entries loop)
- scenario: A page also has a mix whose labelOf expects a mesh subject and reads subject.mesh.name. The loop passes the letter Part to that labeler, throws, and stops listing mixes. It should label subjects belonging to each entry.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: one mix's subject reused across the registry
- confidence: sure

## The debugging listing omits the import needed to enumerate watched mixes
- where: site/src/snippets/guides/debugging/inspect.ts:22 (watched entries loop)
- scenario: Copy the displayed example into a module with the indicated application subjects. The listing strips everything before the separator, including the only import of watched, so the registry call fails with an undefined binding unless readers infer the missing import.
- evidence: read
- severity: low
- fix:
- size: line
- cause: required import hidden above the listing separator
- confidence: sure

## The hand-written loop stops permanently when a draw throws
- where: site/src/snippets/guides/frame-loop/by-hand.ts:16 (tick)
- scenario: A draw throws once while updating a card. The callback exits before replacing the consumed frame ID. Later cues call onWake, which sees that stale ID and never requests another frame. The loop should recover after the failed frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: consumed request ID survives failed frame
- confidence: sure

## The hand-written loop reserves a valid animation frame ID as its sleep sentinel
- where: site/src/snippets/guides/frame-loop/by-hand.ts:12 (tick and onWake)
- scenario: On a long-running page where animation request IDs wrap to 0, a pending frame can have ID 0. A cue before it fires queues a second callback, so an active mix can start two self-rescheduling frame chains. A pending request should be recognized even when its ID is 0.
- evidence: read
- severity: low
- fix:
- size: line
- cause: numeric sentinel overlaps the request ID domain
- confidence: likely

## The ticker listing does not release its document listener or ticker subscriptions
- where: site/src/snippets/guides/frame-loop/ticker.ts:26 (visibilitychange setup)
- scenario: A routed page installs this setup when mounted and removes its cards on navigation. The document listener retains the mix and fires on later visibility changes. If the mix has a looping voice, the ticker keeps scheduling frames and writing to the detached card elements. Teardown should dispose of the listener, ticker subscriptions, and mix.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: setup has no disposal path
- confidence: sure

## The ticker listing hides the imports and kit needed by the displayed code
- where: site/src/snippets/guides/frame-loop/ticker.ts:13 (ticker setup)
- scenario: Copy the displayed listing into a module with a cards array. The listing strips the imports and the CARD kit, leaving mix, CARD, and ticker unresolved. Readers should get the library setup needed to run the shown loop.
- evidence: read
- severity: low
- fix:
- size: line
- cause: executable setup hidden in the declaration preamble
- confidence: sure

## The hand-written loop listing hides the mix it drives
- where: site/src/snippets/guides/frame-loop/by-hand.ts:15 (tick)
- scenario: Copy the displayed listing into a module that supplies draw. The listing omits the mix construction and imports, so the first m.onWake access fails before even requesting a frame.
- evidence: read
- severity: low
- fix:
- size: line
- cause: executable setup hidden in the declaration preamble
- confidence: sure

## The sequence never drives the clock its completion awaits need
- where: site/src/snippets/guides/in-order/sequence.ts:38 (top-level completion awaits)
- scenario: Supply the indicated elements and finite patches, then run the sequence. It cues the voices but never syncs m or hands it to a ticker, so the title cannot play through and the first await never reaches the dataset write. Its driver should also establish the host time before the first cue, which otherwise starts at 0 and can be over by the first animation frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: no clock driver for the sequence's private mix
- confidence: sure

## The sequence listing refers to a mix it never shows how to make
- where: site/src/snippets/guides/in-order/sequence.ts:19 (title cue)
- scenario: Copy the displayed sequence with the three patches and DOM elements supplied. The separator hides the actual heading mix and its channel kit, so the first cue fails on the unresolved m binding.
- evidence: read
- severity: low
- fix:
- size: line
- cause: executable setup hidden in the declaration preamble
- confidence: sure

## The sequence announces successful data loading on an HTTP error
- where: site/src/snippets/guides/in-order/sequence.ts:35 (fetch continuation)
- scenario: The server returns 404 or 500 for /data.json. Fetch fulfills with that response and the snippet announces loaded, releasing the badge's shine even though the data was unavailable. The loaded mark should be emitted only after a successful load.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fetch fulfillment mistaken for HTTP success
- confidence: sure

## The React provider publishes its mix before setting its initial clock
- where: site/src/snippets/guides/react/stage.tsx:41 (StageProvider effect)
- scenario: A descendant cues a 400 ms entrance from an effect when the context mix becomes available, before the first RAF on a page open for several seconds. The cue defaults to start 0, so the first sync advances it past its end and the entrance is never drawn. The provider should establish the frame clock before making the mix available to consumers.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: mix exposed before its first sync
- confidence: sure

## Untracking a React element leaves the last animated transform on it
- where: site/src/snippets/guides/react/stage.tsx:68 (track cleanup)
- scenario: A component keeps its button mounted but turns off animation by removing the tracking ref during a lift. React runs the ref cleanup, which removes the element from the drawing set and drops its subject state. The button keeps the last lift transform indefinitely instead of recovering its previous inline transform.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: ref cleanup releases subject state but leaves the DOM write
- confidence: sure

## The instanced wave changes matrices without refreshing the mesh's culling bounds
- where: site/src/snippets/guides/three/instanced.ts:50 (frame)
- scenario: Three.js computes the InstancedMesh bounding sphere at one wave phase and caches it. Later frames can lift an instance outside that sphere. Near a frustum edge, the renderer can cull the field while that instance should be visible. Marking the matrix buffer for upload does not update the CPU-side sphere.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: animated translations leave the aggregate bounds stale
- confidence: likely

## The instanced wave freezes the active instance count at setup
- where: site/src/snippets/guides/three/instanced.ts:25 (instances initialization)
- scenario: Allocate a mesh for 100 instances, set count to 20 before mounting the wave, then raise count to 40. The frame loop only updates the original 20, so the newly visible instances never receive their grid translations or wave offsets. The subject list and output buffers should cover the current active instances.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cached subjects and buffers sized to the initial active count
- confidence: sure

## Hover tint leaks between meshes that share a material
- where: site/src/snippets/guides/three/meshes.ts:67 (frame)
- scenario: Two parts use the same MeshStandardMaterial and the pointer is over the first part. The loop sets its glow, then the second part writes the base color to the same material. Both render in the base color. If the hovered part is last, both glow. Each part needs independent tint storage.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: per-subject tint written to a shared material
- confidence: sure

## The mesh listing's renderer call is incompatible with a Three.js renderer
- where: site/src/snippets/guides/three/meshes.ts:69 (frame)
- scenario: Provide a WebGLRenderer as renderer. Its render method needs the scene and camera, so the zero-argument call cannot render a frame. The declared zero-argument signature hides this from the snippet checker. The example should pass the scene and camera or explicitly use a supplied drawing callback.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: placeholder signature omits required render arguments
- confidence: sure

## The Three.js listings omit the Blits imports their displayed frames depend on
- where: site/src/snippets/guides/three/instanced.ts:19 (DOT construction)
- scenario: Copy either displayed Three.js listing into a module and supply its scene objects. Both listings strip their first line, so the kit construction and patch factories fail on undefined Blits bindings.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/three/meshes.ts
- size: line
- cause: required imports hidden above the listing separator
- confidence: sure

## The Three.js examples have no way to stop their frame chains
- where: site/src/snippets/guides/three/instanced.ts:51 (frame)
- scenario: Mount either example inside a route, then navigate away and dispose of its scene. The callbacks still reschedule themselves, holding the scene and mix alive and continuing to mutate instance matrices or draw the old meshes. Each example should expose a cleanup that cancels the outstanding request and closes the mix.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/three/meshes.ts
- size: function
- cause: unconditional RAF rescheduling with no retained cancellation handle
- confidence: sure

## Three.js loop cues can skip their initial stagger on first display
- where: site/src/snippets/guides/three/instanced.ts:28 (wave cue)
- scenario: Mount the field on a page already open for several seconds. The wave starts at 0 because no sync has taken place. The first sync lands at the page's existing animation-frame time, so instances whose delays are shorter than that time are already moving on the first draw. The meshes' bob cue has the same issue. Initial stagger should unfold relative to mounting.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/three/meshes.ts
- size: function
- cause: staggered loops cued before their clock is initialized
- confidence: sure

## Guide mixes omit the explicit seek history required for panel scrubbing
- where: site/src/snippets/guides/react/stage.tsx:40 (StageProvider effect)
- scenario: Create the stage or another affected guide mix before mounting the debugger. None sets history with a tape, so the panel cannot seek it backward, contrary to the repository's demo rules. The panel's default history applies only if already configured when the mix is made.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/debugging/inspect.ts, site/src/snippets/guides/frame-loop/by-hand.ts, site/src/snippets/guides/frame-loop/ticker.ts, site/src/snippets/guides/in-order/sequence.ts, site/src/snippets/guides/three/instanced.ts, site/src/snippets/guides/three/meshes.ts
- size: line
- cause: guide mix options omit history and tape
- confidence: sure

## The hand-written loop cannot be disposed when its view is removed
- where: site/src/snippets/guides/frame-loop/by-hand.ts:20 (onWake setup)
- scenario: A component mounts this loop and cues a repeating animation. Removing the component leaves the pending callback and wake listener in place, so the loop continues calling draw on the removed view. Teardown should cancel the frame and unsubscribe the wake listener.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame and wake subscription have no teardown path
- confidence: sure

## The React and Three.js examples bypass focus settling
- where: site/src/snippets/guides/react/stage.tsx:43 (StageProvider frame scheduling)
- scenario: Start a lift in the React stage or leave a Three.js loop running, then move focus to another window while the document stays visible. The examples continue syncing and drawing without the repository's required 400 ms fade to rest on blur or rise on return. The React visibility handler does not handle visible-window blur, and the two Three.js loops have no focus handling.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/three/instanced.ts, site/src/snippets/guides/three/meshes.ts
- size: function
- cause: direct RAF scheduling bypasses the site loop's focus behavior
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
