## A cue from draw can start a second hand-written frame loop
- where: site/src/snippets/guides/frame-loop/by-hand.ts:28 (tick)
- scenario: A host draw cues a voice when an effect reaches a visible milestone. The wake callback schedules a frame because tick cleared the frame ID, and the finally block schedules a second frame because the mix is active. Both callbacks can perpetuate themselves and stop can cancel only the last recorded ID. The loop should keep at most one request pending.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/frame-loop/by-hand.ts
- size: line
- cause: wake and frame completion schedule independently
- confidence: sure

## Stopping the hand-written loop from draw can restart it
- where: site/src/snippets/guides/frame-loop/by-hand.ts:28 (tick)
- scenario: A host unmounts and calls stop from draw while a voice is still playing. The current request ID has already been cleared, and close only unregisters the mix. The finally block sees the active mix and queues another draw after teardown.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/frame-loop/by-hand.ts
- size: function
- cause: frame completion has no stopped state
- confidence: sure

## The hand-written loop counts time spent in a hidden tab
- where: site/src/snippets/guides/frame-loop/by-hand.ts:24 (tick)
- scenario: Switch tabs in the middle of a card animation and return after it would have ended. The next sync includes the hidden interval and skips to the end. The hand-written alternative on the hidden-tabs guide needs the same visibility rebase as the ticker example to pick up where the animation paused.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/frame-loop/by-hand.ts
- size: function
- cause: no visibility rebase
- confidence: sure

## A failed fetch keeps the sequence ticker running indefinitely
- where: site/src/snippets/guides/in-order/sequence.ts:58 (loaded badge cue)
- scenario: Fetch returns 404 or rejects offline. The badge cue stays pending on a mark that neither failure path will announce. The ticker sees a non-inert mix every frame even after the heading and lines stop moving. A terminal fetch failure should leave the badge dark and let the ticker sleep.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/in-order/sequence.ts
- size: function
- cause: terminal fetch failure leaves an unresolved voice
- confidence: sure

## The ordering example has no teardown for an in-flight sequence
- where: site/src/snippets/guides/in-order/sequence.ts:25 (sequence setup)
- scenario: A host mounts the example and removes its DOM while the title is still typing or the fetch is still pending. The ticker remains subscribed and calls draw for the discarded DOM, and a late response can still announce loaded. The host needs teardown that stops drawing and prevents a late fetch completion from changing the retired mix.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/in-order/sequence.ts
- size: function
- cause: ticker and fetch lack a shared lifecycle
- confidence: sure

## The React and Three.js listings skip focus settling
- where: site/src/snippets/guides/react/stage.tsx:49 (StageProvider)
- scenario: Click a lifting card or leave the Three.js row bobbing, then focus another window while the page remains visible. The raw frame loops keep syncing without fading the voices to rest. CLAUDE.md requires the site examples to settle on focus loss, with both mixes included when a demo has a shared transport.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/react/stage.tsx, site/src/snippets/guides/three/meshes.ts, site/src/snippets/guides/three/instanced.ts
- size: function
- cause: frame loops bypass focus handling
- confidence: sure

## Untracking a React element erases its original inline transform
- where: site/src/snippets/guides/react/stage.tsx:76 (track cleanup)
- scenario: A component tracks an element with a React style prop of transform translateX(20px), then removes the stage ref while keeping that element and style prop mounted. The cleanup clears the transform and React sees no changed style prop to restore. Untracking should restore the inline value that preceded the stage's writes.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/react/stage.tsx
- size: function
- cause: tracking discards the prior inline transform
- confidence: sure

## The published Three.js listings cannot be wired together with their shown exports
- where: site/src/snippets/guides/three/instanced.ts:30 (field mix setup)
- scenario: Put each listing in its own module and supply the scene objects. The displayed snippets omit the imports for show and drawField. Adding the natural mutual imports makes the entry mesh module evaluate its field dependency before initializing show, so field mix construction throws on the uninitialized binding. Combining the pasted listings into one module also conflicts on the Pose interface and repeated imports. The shared transport needs an explicit initialization path.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/three/meshes.ts, site/src/snippets/guides/three/instanced.ts
- size: design
- cause: mutually dependent top-level setup
- confidence: sure

## Stopping the Three.js scene leaves the field mix registered
- where: site/src/snippets/guides/three/meshes.ts:117 (stop)
- scenario: A host stops a combined scene and opens another one. The old field mix remains listed because stop closes only the mesh mix and the shared transport and field module still hold the field mix. The debugger can still hold or seek the old scene through that entry. Scene teardown should close both mixes.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/three/meshes.ts, site/src/snippets/guides/three/instanced.ts
- size: function
- cause: teardown closes only one member of the shared transport
- confidence: sure

## Three.js teardown leaves disposed clones assigned to the host meshes
- where: site/src/snippets/guides/three/meshes.ts:120 (stop)
- scenario: Stop the guide before disposing the scene as instructed, or reuse the supplied meshes in another scene. The original material references were overwritten, and each mesh still points at its disposed clone. The host's normal traversal can no longer find the original materials through those meshes to dispose or reuse them.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/three/meshes.ts
- size: function
- cause: material replacement has no ownership restoration
- confidence: sure

## The inspection example queries a fresh mix before any voice or subject has been seen
- where: site/src/snippets/guides/debugging/inspect.ts:26 (voice inspection)
- scenario: Run the listing with the requested kit and part supplied. The fresh mix has no cues, so the voice loop never logs a weight. Its registry entry also lists no subjects, so the example never shows the part's custom label. The listing needs to inspect an already-running mix or first play and probe a sample voice on the part.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/debugging/inspect.ts
- size: function
- cause: inspection runs before the mix has anything to inspect
- confidence: sure

## The badge can shine before the data arrives
- where: site/src/snippets/guides/in-order/sequence.ts:61 (fetch completion)
- scenario: The server sends a 200 status for /data.json and the body then stalls or the connection drops. The fetch promise has already fulfilled with the response headers, so the example announces loaded and the badge shines even though the JSON was never received. The mark should follow successful consumption of the data.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/in-order/sequence.ts
- size: function
- cause: response headers are treated as completed data loading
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

<!-- done: 12 findings, files read: 8 -->
