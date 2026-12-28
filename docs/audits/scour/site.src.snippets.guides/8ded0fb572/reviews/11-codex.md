## Seeking before the title finishes leaves its completion flag set
- where: site/src/snippets/guides/in-order/sequence.ts:71 (title.played continuation)
- scenario: Let the title finish, then use the debug panel to seek back into its type-in. The heading still has data-shown because the promise settled once. The flag should reflect the title at the displayed time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: persistent DOM state written from a one-shot promise
- confidence: sure

## Successful sequence mounts have no teardown
- where: site/src/snippets/guides/in-order/sequence.ts:26 (ticker setup)
- scenario: Mount the guide in a view, load the data successfully, and remove the view while the lines are typing. The pending ticker keeps calling draw against the removed view and the mix stays visible to the debugger while the loop is alive. The host has no cleanup to cancel the loop and unlist the mix on unmount.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cleanup exists only on fetch failure
- confidence: sure

## Lamp input can stay stale after recorded playback catches up
- where: site/src/snippets/guides/patch-library/app.ts:29 (aim)
- scenario: Seek back into the lamp tape, then move the pointer out of the surface and leave it still. The leave handler removes the live pointer but aim returns while there is tape ahead. When playback reaches the end, the recorded pointer can keep lighting a lamp until another pointer or scroll event arrives. The live pointer should take over when playback catches up.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: no input reconciliation at the end of replay
- confidence: sure

## An out-of-bounds captured touch hides another touch that is still over the lamps
- where: site/src/snippets/guides/patch-library/app.ts:32 (aim)
- scenario: Put two fingers on the surface and drag the most recently moved finger outside while it has implicit pointer capture. Its moves still reach the surface, and aim clears the glow even though the other finger is still inside. Choose the latest pointer that is inside the surface.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pointer chosen before bounds filtering
- confidence: sure

## Lamp focus settling runs on a second independent mix clock
- where: site/src/snippets/guides/patch-library/app.ts:63 (mountLamps)
- scenario: Mount the lamps and blur and refocus the page. The focus gain is produced by a second mix with its own sync and rebase, although CLAUDE.md requires multiple mixes in a demo or example to share a transport. The auxiliary mix also has no history and is excluded from the debugger.
- evidence: read
- severity: low
- fix:
- size: design
- cause: focus tween hosted on an independent hidden mix
- confidence: sure

## Mounting lamps in an unfocused document calls draw before cleanup is available
- where: site/src/snippets/guides/patch-library/app.ts:108 (mountLamps)
- scenario: Use the self-unmounting draw callback from app.test.ts and mount while document.hasFocus() is false. The synchronous paint calls draw before the caller has assigned stop. The callback throws, mountLamps never returns its cleanup, and the listeners it installed stay attached. The first draw should be deferred until the host has the cleanup.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: synchronous first paint after installing listeners
- confidence: sure

## The exported Three.js hover helper cannot target the displayed meshes from host code
- where: site/src/snippets/guides/three/meshes.ts:119 (hover)
- scenario: A raycast returns one of the input meshes. The host can pass a structurally valid Part wrapping it, but the glow cue targets that new object while the frame probes the private Part created by meshes.map. The displayed mesh never glows. The helper should accept an input mesh and resolve its registered subject.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: exported helper requires a private subject identity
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
