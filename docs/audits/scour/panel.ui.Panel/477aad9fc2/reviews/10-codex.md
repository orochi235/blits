## Resizing the floating window makes the collapsed pill keep the window's dimensions
- where: packages/panel/src/ui/Panel.tsx:144 (Panel)
- scenario: Resize the floating window with its native resize grip, then click Collapse. The browser writes the new width and height inline. React reuses the outer div for the pill, and its style prop only manages position and viewport width. The pill therefore keeps the inline window dimensions instead of shrinking to its controls. Switching the same panel to docked mode can also retain those dimensions.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/panel.css
- size: function
- cause: native resize dimensions persist on the shared root
- confidence: sure

## A synchronous subscription failure leaves the panel's arm listener registered
- where: packages/panel/src/ui/Panel.tsx:91 (Panel)
- scenario: Mount a Panel on an existing agent whose selected subject hits a throwing application labelOf during the initial snapshot. The agent removes the failed subscription, but Panel already called follow and never returns the cleanup that calls unfollow. As long as the source lives, later arm updates still invoke the failed panel's listener.
- evidence: read
- severity: medium
- size: function
- cause: cleanup is registered only after subscription succeeds
- confidence: sure

## A scaled host can put the floating panel offscreen in the fixed-position fallback
- where: packages/panel/src/ui/place.ts:83 (originOf)
- scenario: In a browser without popovers, mount a pill inside a host at x=800 with transform-origin at its left edge and scale(2). A requested left of 16 renders at 832, so originOf infers 816 and usePlace changes left to -800. The pill then renders at -800 instead of 16, beyond reach.
- evidence: read
- severity: medium
- size: design
- cause: viewport coordinates are converted by translation alone
- confidence: sure

## The fixed-position fallback misses host movement that leaves the panel's size unchanged
- where: packages/panel/src/ui/place.ts:132 (usePlace)
- scenario: In a browser without popovers, put the panel inside a translated host that slides away when an application drawer closes. The host moves the panel's containing block offscreen without a scroll, a window resize, or a resize of the panel. Placement never remeasures the origin, so the panel moves offscreen with the drawer.
- evidence: read
- severity: medium
- size: design
- cause: placement observes size and viewport events only
- confidence: sure

## A portaled top-bar control can start dragging the floating panel
- where: packages/panel/src/ui/place.ts:189 (usePlace)
- scenario: A host supplies a custom menu via the bar prop whose options render in a React portal. A pointer press on an option bubbles to the panel bar through React. The option is outside the bar in the DOM, so the control check misses it and the bar captures its pointer. Moving that pointer moves the panel and interferes with using the menu.
- evidence: read
- severity: medium
- size: line
- cause: React events from outside the drag surface are treated as surface presses
- confidence: sure

## The mix picker describes a nonzero submillisecond grid as zero milliseconds
- where: packages/panel/src/ui/time.ts:21 (gridText)
- scenario: Inspect a mix with grid set to 0.001 ms, as in test/engine/time/grid.test.ts. The mix picker displays “grid 0 ms · 1000000/s” even though the grid is enabled and has a positive interval.
- evidence: read
- severity: low
- size: line
- cause: grid intervals are rounded to whole milliseconds
- confidence: sure

## Subject search can lose canonical equivalence when removing an i dot
- where: packages/panel/src/ui/Panel.tsx:27 (folded)
- scenario: A subject label contains the Lithuanian lowercase accented sequence i followed by combining dot above and acute, as produced when lowercasing Í in Lithuanian. Searching for Í folds to precomposed í. Removing the dot in the label leaves decomposed i plus acute after the final NFC pass, so includes misses a label that would match if the result were normalized again.
- evidence: read
- severity: low
- size: line
- cause: dot removal runs after final normalization
- confidence: sure

## A failed seek send leaves the scrubber showing a time the page never reached
- where: packages/panel/src/ui/Clock.tsx:57 (useScrub)
- scenario: A panel uses wireSource over a Wire backed by a WebSocket. The page clock is held, the adapter starts replacing the socket, and the user drags the scrubber while the new socket is still connecting. WebSocket.send throws, but the panel already committed the pending seek. Further held readings on the same Source cannot clear it because the page never received the command to acknowledge.
- evidence: read
- severity: medium
- size: function
- cause: optimistic seek survives a synchronous send failure
- confidence: sure

## The history note promises playback on a clock the rate menu cannot move
- where: packages/panel/src/ui/Panel.tsx:227 (Notes)
- scenario: The app pauses a mix without tape by setting its own rate to zero, keeps syncing it, and the user holds it in the debugger. The note says playback is available while held. Selecting ×1 only changes the debugger's rate for incoming host timestamps. The underlying mix still interprets those timestamps at its own zero rate, so its clock stays paused.
- evidence: read
- severity: low
- fix: packages/panel/src/protocol.ts, packages/panel/src/agent.ts
- size: design
- cause: playback availability is assumed independently of the underlying clock
- confidence: sure

## Reattaching the panel host can leave its popover out of the top layer
- where: packages/panel/src/ui/place.ts:121 (usePlace)
- scenario: A page reparents the mounted panel host into a transformed or clipped container in one task. Removing the host closes its native popover. If the reinserted panel has the same observed dimensions, the ResizeObserver has no new size to deliver, and there need not be a scroll or resize. enterTopLayer therefore is not retried and the panel can remain displaced or clipped by the new host.
- evidence: read
- severity: medium
- size: function
- cause: popover recovery has no reconnection signal
- confidence: likely

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/panel.css
packages/panel/src/ui/place.ts
packages/panel/src/ui/time.ts

<!-- done: 10 findings, files read: 5 -->
