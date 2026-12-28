## The hand-written loop can skip a cue made before its first frame
- where: site/src/snippets/guides/frame-loop/by-hand.ts:49 (initial scheduling)
- scenario: Mount the listing on a page that has been open for several seconds and cue a 400 ms effect during setup, before the requested frame fires. With no initial sync the cue starts at host time 0, so the first frame finds the effect already finished. It should start from setup, as it does in the ticker listing.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: initial host clock sample deferred to RAF
- confidence: sure

## A failed badge request strands the sequence's completion waits
- where: site/src/snippets/guides/in-order/sequence.ts:64 (fetch rejection handler)
- scenario: Serve the listing without a /data.json route, or let that request fail while the title is typing. The rejection closes the ticker before either effect finishes. Mix.close only unregisters the mix, so it leaves the outstanding played promises pending and the module's top-level await never finishes. A failed badge request should leave the title and lines able to complete, or explicitly settle them as canceled.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: ticker stopped without settling the voices
- confidence: sure

## Rewinding the sequence leaves the heading marked as shown
- where: site/src/snippets/guides/in-order/sequence.ts:71 (title completion)
- scenario: Let the title finish so the code sets data-shown, then seek to a frame halfway through typing. The title pose rewinds but the DOM flag remains set. The flag should follow the title's state on the sought frame.
- evidence: read
- severity: low
- fix:
- size: function
- cause: completion flag written only by a one-shot promise
- confidence: sure

## The lamps settle on a second independent clock
- where: site/src/snippets/guides/patch-library/app.ts:63 (mountLamps settle mix)
- scenario: Mount the lamps and blur or refocus the window. The listing advances the gain tween in a second standalone mix and rebases it separately from the lamp mix. CLAUDE.md requires mixes in one example to share a transport, and the debug panel cannot see or control the unlisted gain mix from the lamps' transport.
- evidence: read
- severity: low
- fix:
- size: design
- cause: separate transport for the focus tween
- confidence: sure

## An unfocused mount calls draw before handing the caller its cleanup
- where: site/src/snippets/guides/patch-library/app.ts:110 (mountLamps initial paint)
- scenario: Use the repository test's pattern where draw calls the returned stop function to unmount. When the document has focus, draw first runs in RAF and stop is initialized. When the document starts unfocused, mountLamps calls draw synchronously while stop is still uninitialized. This throws after the pointer, scroll, blur, and focus listeners are registered, and the caller never receives their cleanup.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: synchronous initial draw on the unfocused path
- confidence: sure

## Lamp proximity ignores layout shifts under a stationary pointer
- where: site/src/snippets/guides/patch-library/app.ts:33 (mountLamps aim)
- scenario: Hold the mouse inside the surface while a sidebar expands and shifts the surface horizontally without scrolling. The pointer stays inside, so there is no pointerleave or pointermove. The next frames still use coordinates from the old bounding rect and brighten the wrong lamp. Proximity should reflect the pointer's position in the current surface rect.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: surface coordinates only refreshed by pointer and scroll events
- confidence: sure

## The Three.js scene counts time spent in a hidden tab
- where: site/src/snippets/guides/three/meshes.ts:102 (frame)
- scenario: Hide the tab while a mesh glow is fading, wait several seconds, and reopen it. RAF stops while hidden, but the listing never rebases the shared transport. The first visible frame advances by the entire hidden interval, completing the fade and jumping the bob, spin, and field wave. Rebasing when frames resume would preserve the scene's playback position through the RAF gap. This concerns the clock gap independently of the site's focus fade.
- evidence: read
- severity: low
- fix:
- size: function
- cause: missing visibility rebase for the shared transport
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
