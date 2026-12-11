## The hand-written loop can start two frame chains when drawing wakes the mix
- where: site/src/snippets/guides/frame-loop/by-hand.ts:28 (tick)
- scenario: The host's draw callback cues a voice after sync, for example to start an effect on a newly drawn card. The wake listener requests a frame while the slot is empty, then finally overwrites that request's ID with a second one. Both callbacks run and reschedule while the mix is active. Stop can cancel only the ID still in the slot.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: final scheduling ignores a pending wake request
- confidence: sure

## Stopping the hand-written loop during draw lets it restart
- where: site/src/snippets/guides/frame-loop/by-hand.ts:28 (tick)
- scenario: Draw triggers the host to unmount the card view while a voice is still playing. Stop sees no pending frame because tick cleared the slot. Close only unregisters the mix, so finally sees the active voice and requests another frame, which continues drawing the unmounted view.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: frame continuation does not observe teardown
- confidence: sure

## An unsuccessful data request keeps the sequence rendering forever
- where: site/src/snippets/guides/in-order/sequence.ts:58 (sequence setup)
- scenario: An offline request or a 404 from /data.json never announces loaded. The badge correctly never shines, but its pending voice never leaves the mix. Even after the heading, underline and lines finish, the ticker keeps syncing and drawing on every frame because a pending voice makes the mix non-inert.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: unresolved badge cue survives terminal fetch failure
- confidence: sure

## The React stage erases a host-owned inline transform when its ref detaches
- where: site/src/snippets/guides/react/stage.tsx:76 (StageProvider track cleanup)
- scenario: A child registers an element whose React style sets an inline rotation, then switches its ref off while keeping the same element mounted and the rotation prop unchanged. The stage replaces the transform while drawing and clears it on detach. React has no style change to commit, so the original rotation disappears even though the child still specifies it.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: ref cleanup clears the transform without restoring its previous value
- confidence: sure

## Connecting the two three.js listings as modules can read the transport before initialization
- where: site/src/snippets/guides/three/instanced.ts:30 (field mix setup)
- scenario: A reader uses meshes.ts as the scene entry and imports drawField from instanced.ts, then imports show back from meshes.ts as directed by the shared-transport listing. Evaluating the scene entry evaluates the field module first, where mix reads the imported const show before meshes.ts has initialized it. The scene throws before requesting a frame.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/three/meshes.ts
- size: design
- cause: eager field setup across a circular module dependency
- confidence: sure

## Stopping the three.js scene leaves its field mix registered
- where: site/src/snippets/guides/three/meshes.ts:119 (stop)
- scenario: A host mounts the two listings together, stops the scene, then mounts another scene or opens the debug panel again. The shared transport exported as show still holds the field mix, but stop closes only the mesh mix. The old field remains visible to the debugger despite its scene no longer drawing.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/three/instanced.ts
- size: function
- cause: teardown omits the field mix
- confidence: sure

## Three.js mesh teardown leaves disposed clones installed on host meshes
- where: site/src/snippets/guides/three/meshes.ts:120 (stop)
- scenario: The host supplies meshes with a shared material and later reuses those meshes in another scene. Setup overwrites their material slots with clones and forgets the originals. Stop disposes the clones with their last animated tint still set and leaves those clones installed, so reused meshes lose the original shared material and may retain the hover tint.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: original material ownership is lost when cloning
- confidence: sure

## The hand-written loop counts time spent in a hidden tab
- where: site/src/snippets/guides/frame-loop/by-hand.ts:24 (tick)
- scenario: A reader uses the hand-written alternative from the hidden-tabs guide, cues a trip, and switches tabs mid-animation. When frames resume, sync receives the full elapsed host time and can finish the trip immediately. The ticker listing rebases on return to preserve the position, but the hand-written alternative never rebases.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: visibility changes never reach the mix clock
- confidence: sure

## Three.js's actual instance matrix does not satisfy the field listing's type
- where: site/src/snippets/guides/three/instanced.ts:6 (InstancedMesh)
- scenario: A TypeScript reader supplies a real three.js InstancedMesh to the listing's structural InstancedMesh interface. The real instanceMatrix is an InstancedBufferAttribute whose inherited array has type TypedArray, which cannot be assigned to the listing's narrower Float32Array even though the standard constructor actually allocates one.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: structural field type is narrower than three.js's public declaration
- confidence: sure

## The three.js frame queues another draw when a render callback stops the scene
- where: site/src/snippets/guides/three/meshes.ts:106 (frame)
- scenario: The host stops the example in a three.js onAfterRender callback while swapping scenes. Stop cancels the RAF ID for the callback already in progress and disposes the clones. Once renderer.render returns, frame schedules a fresh RAF that touches the disposed scene again.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: frame rescheduling does not observe an in-frame stop
- confidence: sure

## The sequence gives an unmounting host no way to stop drawing or cancel data loading
- where: site/src/snippets/guides/in-order/sequence.ts:26 (sequence setup)
- scenario: A host mounts the sequence in a routed view and leaves while typing or loading is in progress. The ticker's draw callback and mix stay active on the old elements, and a successful late response still announces loaded. The listing keeps neither a teardown entry point nor a request cancellation path, so the caller cannot end the example at unmount.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: sequence lifecycle is bound to module evaluation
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

<!-- done: 11 findings, files read: 8 -->
