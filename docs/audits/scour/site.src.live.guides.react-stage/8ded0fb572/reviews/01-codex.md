## Scrubbing before Data loaded leaves the action disabled on the earlier timeline
- where: site/src/live/guides/in-order.ts:132 (onLoad)
- scenario: Click Data loaded, then scrub to before the announcement. The badge has no announcement at that point, but the button stays disabled, preventing the user from triggering the reveal on a new branch.
- evidence: read
- severity: medium
- size: function
- cause: button state lives outside the recorded timeline
- confidence: sure

## Resizing the physics canvas leaves the simulated wall and tidy row at the old width
- where: site/src/live/guides/physics.ts:43 (demo setup)
- scenario: Start the demo at a wide viewport and narrow it. The canvas draws at the new client width, but the right wall and tidy destinations stay at the original width, so boxes remain or move outside the visible canvas.
- evidence: read
- severity: medium
- size: design
- cause: simulation geometry captures the initial canvas width
- confidence: sure

## The in-order scrubber moves while paused but the report stays on the old frame
- where: site/src/live/guides/in-order.ts:138 (onInput)
- scenario: Pause the stage after the report types in and drag its Time slider backward. The seek changes the mix, but the stage loop is stopped and the input handler never draws the sought pose. Text and badge stay at their previous state until Play.
- evidence: read
- severity: medium
- size: function
- cause: redraw is available only through the running frame callback
- confidence: sure

## The in-order demo creates a separate frame-time origin
- where: site/src/live/guides/in-order.ts:157 (demo frame callback)
- scenario: Start the demo after the page has been open for several seconds. The demo captures the first RAF timestamp and sends elapsed time from that private origin to the mix after syncing at zero. CLAUDE.md requires the demo to pass frame time to the mix and let the mix own its clock.
- evidence: read
- severity: low
- size: function
- cause: manual timestamp normalization
- confidence: sure

## The simulated hidden interval can end with the demo still reporting hidden
- where: site/src/live/guides/frame-loop.ts:109 (hide click handler)
- scenario: Click Hide, then pause the stage before the timeout expires. The timeout clears the hide timer but skips waking the ticker while paused. The status stays hidden and the Hide control becomes available again, even though the actual state is now paused.
- evidence: read
- severity: low
- size: line
- cause: the timeout leaves status updates to a frame it may never request
- confidence: sure

## Window blur stops the frame-loop demo without settling its trip
- where: site/src/live/guides/frame-loop.ts:142 (blur)
- scenario: Switch windows halfway through a trip. The ticker stops immediately and leaves the bar partway across the lane. CLAUDE.md requires the voices to fade to rest on blur and rise again on focus, with an exception for demos that seek backward.
- evidence: read
- severity: low
- size: design
- cause: custom focus handling stops the ticker immediately
- confidence: sure

## Tidy places neighboring physics boxes on top of each other in narrow stages
- where: site/src/live/guides/physics.ts:76 (tidy cue setup)
- scenario: Click Tidy with a 300 px canvas. Twelve 24 px boxes are spaced about 23 px apart at their fully weighted destinations and visibly overlap in the supposedly tidy row. Below 288 px a single row of twelve nonoverlapping boxes cannot fit at all.
- evidence: read
- severity: low
- size: function
- cause: one fixed-count row is used regardless of available space
- confidence: sure

## A seek into an older React card lift reports resting
- where: site/src/live/guides/react-stage.tsx:118 (Card)
- scenario: Click the same card twice, then seek to a frame where its first lift was live and the second click had yet to happen. The first lift moves the card again, but the label only checks the second handle, so it reports resting.
- evidence: read
- severity: medium
- size: function
- cause: only the most recent lift handle is retained
- confidence: sure

## An animated Three mesh can retain its hover glow after moving away from a stationary pointer
- where: site/src/live/guides/three.ts:161 (point)
- scenario: Move the pointer just inside a rotating mesh's silhouette and hold it still while the silhouette moves clear of that point. The glow and pointer cursor remain until another pointer event because the hit test is never refreshed as the meshes move.
- evidence: read
- severity: low
- size: function
- cause: hover hit testing runs only on pointer events
- confidence: sure

## Three resizes its drawing buffer every frame after the device pixel ratio changes
- where: site/src/live/guides/three.ts:258 (demo frame callback)
- scenario: Start the demo at device pixel ratio 1, then move the window to a display at ratio 2 without remounting. The resize check expects the live ratio, but setSize still uses the renderer's original ratio. The buffer remains at the old resolution and the resize condition stays true on every frame. Fractional ratios can also leave the condition true because the check rounds while Three floors the size.
- evidence: read
- severity: medium
- size: function
- cause: the resize check uses a different pixel ratio and rounding rule from the renderer
- confidence: sure

## A failed WebGL initialization leaves the Three guide without a working demo or cleanup
- where: site/src/live/guides/three.ts:99 (demo setup)
- scenario: Open the guide in a browser where WebGL context creation fails. The renderer constructor throws after the canvas is appended and before setup registers cleanup or returns a stop function.
- evidence: read
- severity: medium
- size: function
- cause: renderer construction runs unguarded after DOM insertion
- confidence: sure

## Files read

site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/physics.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/three.ts

<!-- done: 11 findings, files read: 6 -->
