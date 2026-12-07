## Resizing the physics canvas leaves the walls and tidy row at the old width
- where: site/src/live/guides/physics.ts:43 (demo setup)
- scenario: Start the demo on a narrow window and widen it while it is still visible → the canvas and drawn floor widen, but boxes still bounce at the old invisible right wall and tidy into the old footprint. Shrinking instead can leave boxes and tidy positions outside the canvas.
- evidence: read
- severity: medium
- fix: site/src/live/guides/physics.ts
- size: design
- cause: simulation geometry and authored targets capture the initial pixel width while rendering uses the current width
- confidence: sure

## Scrubbing before the load event leaves the load button disabled
- where: site/src/live/guides/in-order.ts:130 (onLoad)
- scenario: Press Data loaded, scrub back before the announcement, then release and press Data loaded again to fire it at the new position → the badge rewinds, but the button stays disabled because its state only follows the original DOM click. The button should reflect whether the announcement has happened at the displayed time and permit a new announcement on the rewound branch.
- evidence: read
- severity: medium
- fix: site/src/live/guides/in-order.ts
- size: function
- cause: button state is written once outside the seekable score
- confidence: sure

## The sequence subtracts a private time origin from every frame timestamp
- where: site/src/live/guides/in-order.ts:155 (demo frame callback)
- scenario: Start the sequence when the browser animation timeline is already several seconds old → the demo sends every sync a private elapsed timestamp while the rest of the site uses the frame timestamp. The site rule requires syncing the mix with now and letting it own the clock. The initial cues can be anchored by initializing on that same clock.
- evidence: read
- severity: low
- fix: site/src/live/guides/in-order.ts
- size: function
- cause: sync at zero paired with a manually stored first frame timestamp
- confidence: sure

## The ticker can advance the trip while the live demo is paused or hidden
- where: site/src/live/guides/frame-loop.ts:68 (run)
- scenario: Pause the demo and use Run again, or change the mix from the debug panel while Hide is active → ticker.add schedules an initial frame unconditionally, and the ticker's mix subscription restarts it on a wake even after stop. A live voice then keeps frames running because the after callback only changes the status text. It should draw the held pose without advancing until the relevant hold is released.
- evidence: read
- severity: medium
- fix: site/src/live/guides/frame-loop.ts
- size: function
- cause: an unconditional ticker registration and wake subscription bypass the demo's pause and hide state
- confidence: sure

## Blurring the frame-loop demo stops a moving trip at full weight
- where: site/src/live/guides/frame-loop.ts:141 (blur)
- scenario: Switch windows halfway through a trip → the bar stays frozen in the middle of the lane at full weight. The repo's focus behavior calls for settling the voices to rest over 400 ms and rising again on focus. This demo has no backward scrubber that requires disabling settle.
- evidence: read
- severity: medium
- fix: site/src/live/guides/frame-loop.ts
- size: design
- cause: the custom blur handler stops the ticker immediately
- confidence: sure

## Seeking to an earlier lift leaves a moving card labeled resting
- where: site/src/live/guides/react-stage.tsx:118 (Card)
- scenario: Click a card, wait until that lift finishes, click it again, then seek to the middle of the first lift in the panel → the first voice moves the card, while the label checks only the second handle, which is not live at the sought time. It should show lifted whenever a click lift is active on that card.
- evidence: read
- severity: medium
- fix: site/src/live/guides/react-stage.tsx
- size: function
- cause: a single latest handle stands in for all replayable lift voices
- confidence: sure

## Three.js hover glow follows the last pointer event instead of the moving mesh
- where: site/src/live/guides/three.ts:160 (point)
- scenario: Point at the edge of a rotating box and hold the mouse still → when the surface moves away from the pointer, the old part can stay glowing and the cursor stays in its hover style. Conversely, a mesh moving under the stationary pointer does not start glowing.
- evidence: read
- severity: medium
- fix: site/src/live/guides/three.ts
- size: function
- cause: hit testing only runs on pointermove
- confidence: sure

## Three.js sizing can skip initialization or reset the drawing buffer on every frame
- where: site/src/live/guides/three.ts:258 (demo frame callback)
- scenario: Open a 300 CSS pixel wide scene at DPR 1 → the canvas already has the default width of 300, so the resize never sets the intended height or camera projection. At a 301 CSS pixel width and DPR 1.5, the renderer floors the buffer width to 451 but the guard compares it with 452, causing a drawing-buffer reset each frame.
- evidence: read
- severity: medium
- fix: site/src/live/guides/three.ts
- size: function
- cause: a width-only check against a rounded dimension the renderer floors
- confidence: sure

## Physics history replays the world with the current Tidy input
- where: site/src/live/guides/physics.ts:51 (demo setup)
- scenario: Let the boxes fall, click Tidy and wait for the row, then seek in the debug panel to before the click → the weight signal can read the current tidy target while reconstructing the earlier pose. Letting the clock advance again cannot replay the Tidy click at its original time because level.set mutates a closure outside the tape. The guide promises that seeking restores the original displayed poses.
- evidence: read
- severity: medium
- fix: site/src/live/guides/physics.ts
- size: design
- cause: host-driven crossfade input is neither recorded as a history input nor expressed as a taped mix action
- confidence: sure

## The tidy row overlaps colliders at narrow widths and sinks them into the floor
- where: site/src/live/guides/physics.ts:76 (demo setup)
- scenario: Open the demo at a 300 CSS pixel canvas width and press Tidy → centers are about 22.9 pixels apart for boxes 24 pixels wide, so adjacent boxes overlap. At every width the authored center height is SIZE, putting their bottoms at zero while the floor collider extends to 0.05. Let go hands Rapier overlapping bodies to separate instead of releasing them from clear positions.
- evidence: read
- severity: medium
- fix: site/src/live/guides/physics.ts
- size: function
- cause: fixed one-row layout ignores collider diameter and the floor's upper surface
- confidence: sure

## Catch up charges hidden time even while the live demo is paused
- where: site/src/live/guides/frame-loop.ts:112 (Hide timeout)
- scenario: Select Catch up, hide during a trip and press the live demo's Pause before the timeout → the timeout explicitly syncs the mix while held and counts the hidden interval even after Pause was pressed. On Play the bar jumps from its displayed pose. Paused time should be excluded from catch-up.
- evidence: read
- severity: medium
- fix: site/src/live/guides/frame-loop.ts
- size: function
- cause: a direct timeout sync advances the mix without accounting for hold transitions during Hide
- confidence: sure

## Re-entering a card during its hover fade makes it overshoot the hovered pose
- where: site/src/live/guides/react-stage.tsx:128 (Card)
- scenario: Hover until the raised pose settles, leave, then immediately re-enter → the old raised voice still contributes during its 300 ms fade while a second raised voice comes in over 150 ms. Their sum and product temporarily lift and enlarge the card beyond its steady hover pose even with breathing stopped.
- evidence: read
- severity: low
- fix: site/src/live/guides/react-stage.tsx
- size: function
- cause: re-entry cues an additive copy instead of reversing the existing hover fade
- confidence: sure

## The Three.js panel can raycast through points outside its canvas
- where: site/src/live/guides/three.ts:150 (under)
- scenario: Arm panel picking and move or click just outside the canvas edge where the animated field extends beyond the camera viewport → the document-level picker still calls under, which extrapolates a ray outside the rendered viewport and can select a clipped instance before the panel tries the actual DOM hit.
- evidence: read
- severity: low
- fix: site/src/live/guides/three.ts
- size: line
- cause: canvas coordinates are projected without checking canvas bounds
- confidence: likely

## Resuming a frame-loop run started while paused skips its opening trip
- where: site/src/live/guides/frame-loop.ts:160 (run)
- scenario: Press Pause, then Run again, then Play → a normal run cues the opening trip automatically, but this run draws an idle bar because the only initial cue was skipped and going merely wakes the ticker. The user has to press Cue a trip to start the restarted demonstration.
- evidence: read
- severity: low
- fix: site/src/live/guides/frame-loop.ts
- size: function
- cause: startup cues are gated on initial focus and pause state with no deferred initialization
- confidence: sure

## Seeking across Stop breathing leaves the toggle out of sync with the effect
- where: site/src/live/guides/react-stage.tsx:170 (BreatheSwitch)
- scenario: Stop breathing, wait for the fade to finish, then seek in the debug panel to before the stop → the tape restores the earlier looping voice, but React still says Breathe. Clicking it cues a second loop instead of stopping the one currently playing.
- evidence: read
- severity: medium
- fix: site/src/live/guides/react-stage.tsx
- size: design
- cause: component mount state and the tape independently own the same on/off decision
- confidence: sure

## Animated instance matrices can exceed the bounds Three.js uses for picking
- where: site/src/live/guides/three.ts:255 (demo frame callback)
- scenario: Let the field render and then pick near the top edge of an outer instance while the wave lifts it → the instance matrix has moved but Three.js can reject the ray against the field's cached bounding sphere from an earlier pose before checking the individual boxes.
- evidence: read
- severity: low
- fix: site/src/live/guides/three.ts
- size: function
- cause: matrix buffer updates never invalidate or conservatively expand the instanced mesh bounds
- confidence: likely

## Files read
site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/physics.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/three.ts

<!-- done: 16 findings, files read: 6 -->
