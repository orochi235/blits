## A failed data request can leave the sequence module awaiting playback forever
- where: site/src/snippets/guides/in-order/sequence.ts:65 (fetch rejection handler)
- scenario: A fast 404 or invalid JSON arrives while the title is still typing. The catch closes the ticker and unregisters the mix, but neither action ends the voices or settles their playback promises. The module's top-level await on title.played stays pending, blocking dependent modules. The error path should finish or cancel the pending sequence.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: frame teardown without settling awaited playback
- confidence: sure

## The title's completion marker survives a seek to before the title played
- where: site/src/snippets/guides/in-order/sequence.ts:71 (title completion)
- scenario: Play until data-shown is set, then seek the heading mix back to when the title was still typing. The voice rewinds while the heading still carries the completion marker. The marker should follow the title's current playback state.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: one-way DOM update from a playback promise
- confidence: sure

## The lamp mix and its focus fade use separate transports
- where: site/src/snippets/guides/patch-library/app.ts:63 (mountLamps)
- scenario: Mount the lamp example and seek its named mix in the debug panel. The lamp clock rewinds while the separately created focus mix keeps its own clock and frame sync. CLAUDE.md requires multiple mixes in one example to share a transport.
- evidence: read
- severity: low
- fix: 
- size: design
- cause: two implicit transports in one example
- confidence: sure

## A pointer move skipped during history playback never reaches the lamps
- where: site/src/snippets/guides/patch-library/app.ts:29 (mountLamps aim)
- scenario: Seek back before a recorded pointer update, move the pointer to a different lamp, and leave it still while playback catches up. The event updates the pointer map, but aim returns while the tape has calls ahead. When playback reaches the tip, frames never apply the saved position, so the lamps keep using the old input until another pointer or scroll event.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: no reconciliation when recorded playback reaches the present
- confidence: sure

## The lamp pointer drifts when a resize moves the surface
- where: site/src/snippets/guides/patch-library/app.ts:61 (mountLamps input registration)
- scenario: Leave the pointer over a lamp in a centered surface and change the viewport width. The surface moves, but with no pointer or scroll event the host retains the old local coordinates and highlights the wrong spot. The coordinates should be recalculated against the new bounds.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: no bounds update on resize
- confidence: sure

## The hand-written loop allows a cue to age from time zero before its first frame
- where: site/src/snippets/guides/frame-loop/by-hand.ts:49 (initial request)
- scenario: Copy the hand-written loop and cue a 400 ms card animation immediately after setup from a page that has already been open for seconds. Setup requests a frame but never initializes the mix clock. The cue starts at zero and the first sync is already beyond its end, so the card never animates.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: unsynced mix exposed to cues
- confidence: sure

## A host cannot address a rendered part through the Three.js hover helper
- where: site/src/snippets/guides/three/meshes.ts:119 (hover)
- scenario: A raycast gives the host a mesh. Passing a type-correct Part built around that mesh cues the glow on the new object, while frame probes the private Part created by the listing. The mesh never glows. The helper needs to resolve the raycast mesh to the same subject the frame probes.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: private subject identity required by public hover helper
- confidence: sure

## Running hover cleanup after stopping the scene throws
- where: site/src/snippets/guides/three/meshes.ts:121 (hover cleanup)
- scenario: Start a hover, stop the scene while the pointer is still over the part, then run the outstanding hover cleanup while removing pointer handlers. Stop has dropped the mix from its transport, so the cleanup's h.fade() throws on the detached mix. Cleanup should be safe after the scene stops.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: hover cleanup writes after transport detachment
- confidence: sure

## Mounting lamps in an unfocused document can call draw before teardown is available
- where: site/src/snippets/guides/patch-library/app.ts:108 (mountLamps initial paint)
- scenario: Use the adjacent test's pattern in which draw calls the stop function returned by mountLamps. In an unfocused document, mountLamps calls draw synchronously before returning stop. The callback throws when it accesses the uninitialized stop binding, and the already-installed listeners survive the failed mount. The first draw should run after setup returns.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: unfocused startup draws synchronously before returning cleanup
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
<!-- done: 9 findings, files read: 10 -->
