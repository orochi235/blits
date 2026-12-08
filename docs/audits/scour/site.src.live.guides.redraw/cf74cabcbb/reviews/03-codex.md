## Paused React cards stop redrawing after the first edit
- where: site/src/live/guides/react-stage.tsx:71 (StageProvider)
- scenario: Pause the live stage, change a card or the breathing switch, let the requested frame draw, then change another card without resuming. The listener gets at most one wake before another sync, and the paused loop never syncs, so later edits can leave transforms and lift labels at the previous draw.
- evidence: read
- severity: medium
- fix: site/src/live/guides/react-stage.tsx
- size: function
- cause: redraws rely solely on a wake gated by sync
- confidence: sure

## Stopping the React demo leaves the host and counters in the root
- where: site/src/live/guides/react.ts:29 (run)
- scenario: Call the returned stop function and let its queued unmount run. The cards disappear, but the empty host and stale counters remain. Running the same demo on the root again adds a second set of counters. The Live wrapper masks this by clearing the entire root after stopping.
- evidence: read
- severity: low
- fix: site/src/live/guides/react.ts
- size: function
- cause: cleanup unmounts only the React subtree
- confidence: sure

## Stopping the in-order demo leaves a frozen report and inert controls
- where: site/src/live/guides/in-order.ts:103 (demo setup)
- scenario: Start the demo on a root, then call its stop function. The loop and handlers are released but the report, slider, and button stay in the root, and a new run appends a second copy. The Live wrapper masks this by clearing the root.
- evidence: read
- severity: low
- fix: site/src/live/guides/in-order.ts
- size: line
- cause: no removal registered for the inserted wrapper
- confidence: sure

## A retained redraw request can schedule work after stop
- where: site/src/live/guides/redraw.ts:6 (redraws)
- scenario: Stop a redraw subscription when no callback is queued, then invoke its returned request callback. It still queues a draw. If a callback was queued at stop, the canceled ID remains set instead. In either case the stop state depends on whether a frame happened to be queued.
- evidence: read
- severity: low
- fix: site/src/live/guides/redraw.ts
- size: function
- cause: request has no stopped guard
- confidence: sure

## The three.js demo makes hover cue decisions inside its animation loop
- where: site/src/live/guides/three.ts:270 (demo frame callback)
- scenario: Leave the pointer still while the bob and spin move a mesh into or out of the hit ray. After drawing, the frame callback calls hover(), which can cue, rise, or fade a voice. This makes the frame callback author score changes, while CLAUDE.md restricts it to syncing, probing, and drawing.
- evidence: read
- severity: medium
- fix: site/src/live/guides/three.ts
- size: design
- cause: render frames also drive hover transitions
- confidence: sure

## A seek can exempt a restored hover glow from the blur fade
- where: site/src/live/guides/three.ts:177 (window blur handler)
- scenario: Hover a mesh, then use the panel to seek to a frame with that glow still live. Without moving the pointer again, switch to another window. The seek set stale, so the blur callback's hover() returns before fading the glow. The loop's settle list filters out every hover voice as well, leaving the restored glow live as the rest of the scene settles.
- evidence: read
- severity: medium
- fix: site/src/live/guides/three.ts
- size: function
- cause: the seek guard also suppresses blur cleanup
- confidence: sure

## Stopping a newer three.js demo leaves the older live scene unpickable
- where: site/src/live/guides/three.ts:211 (demo setup)
- scenario: Run the guide on two roots, then stop the newer run. Its offer replaced the first run's callbacks and its cleanup clears the global offer. The first canvas still renders, but the panel can no longer pick or outline anything in it.
- evidence: read
- severity: low
- fix: site/src/live/guides/three.ts
- size: design
- cause: single active picker registration without fallback
- confidence: sure

## Instanced drawing reads packed poses by instance ID instead of list position
- where: site/src/live/guides/three-render.ts:82 (drawThree)
- scenario: Draw a field with two selected IDs such as [5, 9]. pull() puts their poses in the first and second column slots. drawThree instead reads slots 5 and 9 and writes neutral sizes and offsets to the selected instances. The current full consecutive list masks the error.
- evidence: read
- severity: low
- fix: site/src/live/guides/three-render.ts
- size: line
- cause: conflated packed array position and destination instance index
- confidence: sure

## React hover can stay raised after the panel restores a past hover
- where: site/src/live/guides/react-stage.tsx:141 (Card)
- scenario: Hover a card and move to the panel, then seek back into the fully raised part of that hover. The mix restores the raise while the pointer is already outside the card. On the new branch, for example after clicking a different card to cut off the recorded leave, the raise stays live indefinitely because the restored card will get no pointer-leave event.
- evidence: read
- severity: medium
- fix: site/src/live/guides/react-stage.tsx
- size: function
- cause: hover event state is not reconciled after history seeks
- confidence: likely

## The React guide describes a completion callback that the live card does not use
- where: site/src/live/guides/react-stage.tsx:126 (Card)
- scenario: Read the guide's explanation that the demonstrated label updates when a lift starts and again when done resolves, then inspect the running example. Its effect instead polls tagged voice state after each draw, including after a seek. Readers following the guide to reproduce the demo's seek-aware label will get different behavior from the stated completion-only approach.
- evidence: read
- severity: low
- fix: site/src/pages/guides/react.mdx
- size: line
- cause: guide prose predates the frame-based state read
- confidence: sure

## Files read

site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts
site/src/live/guides/three-fit.ts
site/src/live/guides/three-render.ts
site/src/live/guides/three.ts

<!-- done: 10 findings, files read: 7 -->
