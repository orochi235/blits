## The hand-written loop can queue two frames and lose one cancellation handle
- where: site/src/snippets/guides/frame-loop/by-hand.ts:28 (tick)
- scenario: A host draw calls `m.cue` in response to a probe detecting a change. The wake listener queues a frame while `draw()` runs, then the finally block queues another and overwrites its ID. The loop draws twice per display frame, and stopping it can cancel only the recorded request.
- evidence: read
- severity: medium
- size: line
- cause: the finally block bypasses wake's pending-frame guard
- confidence: sure

## Stopping the hand-written loop from its drawing callback restarts it
- where: site/src/snippets/guides/frame-loop/by-hand.ts:28 (tick)
- scenario: The host unmounts from `draw()` while a voice is still playing. `stop()` runs with no frame ID and `close()` only unregisters the mix. The finally block sees an active voice and queues a new frame that draws after unmount.
- evidence: read
- severity: medium
- size: function
- cause: teardown sets no stopped flag for the in-progress frame
- confidence: sure

## A cue made during loop setup can finish before its first draw
- where: site/src/snippets/guides/frame-loop/ticker.ts:23 (ticker setup)
- scenario: The host adds the guide's mix and immediately cues a 400 ms entrance on a page already open for a second. Adding to the ticker requests a frame without syncing first, so the cue starts at clock zero and the first timestamp skips the entire entrance. The hand-written version also queues its first frame without syncing before a host cue.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/frame-loop/by-hand.ts
- size: line
- cause: the first sync is deferred until after setup cues can be issued
- confidence: sure

## A failed data request leaves the sequence drawing forever
- where: site/src/snippets/guides/in-order/sequence.ts:64 (fetch rejection handler)
- scenario: The request fails offline or returns a 404. The badge's unresolved anchor leaves its voice pending indefinitely, and the mix treats pending voices as non-inert. After the heading and lines finish, the ticker still calls `draw` every frame. The failed request should retire the badge cue so the finished sequence can sleep.
- evidence: read
- severity: medium
- size: function
- cause: neither failure path removes the waiting voice
- confidence: sure

## The data-loaded mark can fire before the data arrives
- where: site/src/snippets/guides/in-order/sequence.ts:61 (fetch fulfillment handler)
- scenario: A server sends successful headers and streams the JSON body slowly, or the connection closes partway through the body. The fetch promise fulfills on the headers, so the example announces `loaded` and starts the badge even though the response data is still pending or never arrives.
- evidence: read
- severity: low
- size: function
- cause: the fetch response body is never consumed
- confidence: sure

## Untracking a React element discards its original inline transform
- where: site/src/snippets/guides/react/stage.tsx:76 (StageProvider track cleanup)
- scenario: Attach the provider's ref to a mounted element with an inline `rotate(10deg)`, then stop tracking it while leaving it mounted, as the guide supports. A frame replaces the inline transform and cleanup clears it, so the element loses its original rotation after the guide has released it.
- evidence: read
- severity: low
- size: function
- cause: cleanup clears the property without preserving its prior value
- confidence: sure

## Importing the two Three.js listings into each other reads the transport before initialization
- where: site/src/snippets/guides/three/instanced.ts:30 (field mix initialization)
- scenario: Put the listings in their named modules, wire the declared `show` and `drawField` with imports from the other listing, and import `meshes.ts` as the scene entry point. Its dependency `instanced.ts` evaluates first and immediately reads the still-uninitialized `show` export. The scene throws before its first frame.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/three/meshes.ts
- size: design
- cause: the field is constructed at module scope from a transport exported by its caller
- confidence: sure

## Stopping the mesh scene leaves the instanced field mix registered
- where: site/src/snippets/guides/three/meshes.ts:119 (stop)
- scenario: Run the combined scene, unmount it with `stop()`, and mount a fresh scene. The old field mix was never closed and is still strongly reachable through the exported transport and its members, so the debugger still lists a field whose renderer has stopped.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/three/instanced.ts
- size: function
- cause: teardown closes only the meshes' mix on the shared transport
- confidence: sure

## The sequence leaves its drawing loop active after its host unmounts
- where: site/src/snippets/guides/in-order/sequence.ts:26 (ticker setup)
- scenario: Mount the example in a routed page and navigate away while the title is animating or the request is pending. The example exposes no teardown for the ticker, its draw callback, or the mix. The next frame still calls the host draw against its old elements, and a later successful fetch can start the badge on the unmounted page.
- evidence: read
- severity: medium
- size: function
- cause: the sequence has setup for the frame loop and request but no matching teardown
- confidence: sure

## Cloning mesh materials loses the originals before scene disposal
- where: site/src/snippets/guides/three/meshes.ts:76 (parts initialization)
- scenario: Run the listing on an already rendered row whose meshes share one material, with the material owned through the meshes. Setup replaces every reference on the meshes with a clone. At teardown the listing disposes only the clones, and the host traversing the scene to dispose materials can no longer reach the original to release its renderer resources.
- evidence: read
- severity: low
- size: function
- cause: material replacement preserves neither the original reference nor its disposal ownership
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

<!-- done: 10 findings, files read: 8 -->
