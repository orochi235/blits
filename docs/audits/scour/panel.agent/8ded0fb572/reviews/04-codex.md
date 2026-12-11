## A shadow container wins over the registered slotted element directly under the pointer
- where: packages/panel/src/picking.ts:45 (at)
- scenario: Register both a light-DOM button and the shadow-root wrapper around the slot it occupies, then arm picking and click the button. The composed path starts at the button, but the shadow-only pass skips it and returns the wrapper before document hit testing can select the button itself.
- evidence: read
- severity: medium
- fix: packages/panel/src/picking.ts
- size: function
- cause: shadow path lookup skips light-DOM descendants
- confidence: sure

## Circle drawing gives the wrong outline under rotated nonuniform screen scaling
- where: packages/panel/src/circles.ts:53 (Circles.draw)
- scenario: A canvas uses a screen mapping that doubles world X and rotates the view by 90 degrees. A unit world circle should display with horizontal radius 1 and vertical radius 2. The rendered ellipse has horizontal radius 2 and vertical radius 1 because the transformed X vector's length is always assigned to the horizontal radius.
- evidence: read
- severity: medium
- fix: packages/panel/src/circles.ts
- size: function
- cause: projected axis directions are discarded
- confidence: sure

## A transformed body offsets outlines and circles from their client coordinates
- where: packages/panel/src/outline.ts:22 (Outline.show)
- scenario: An app scales or translates its body with a CSS transform. Hovering a DOM subject gives a bounding rect that already includes that transform, but the fixed overlay is appended inside the transformed body's containing block, which transforms the outline again. The same happens when drawing circles with a screen callback that returns client coordinates.
- evidence: read
- severity: medium
- fix: packages/panel/src/circles.ts
- size: design
- cause: client-space overlays are mounted in a transformed containing block
- confidence: sure

## A newly connected panel gets the selected subject without its historical samples
- where: packages/panel/src/agent.ts:373 (subscribe)
- scenario: Select a subject with history over the documented wire, leave the mix idle, and reconnect the panel to the existing agent. The initial snapshot reports the selected subject, voices, and marks, but never sends the backfill that selecting the subject normally sends. Its plots stay empty until new samples arrive or the user picks the subject again.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: function
- cause: subscription snapshot omits selected subject samples
- confidence: sure

## A synchronous wake can leave a disposed agent holding the app clock
- where: packages/panel/src/agent.ts:286 (send)
- scenario: On a synced transport, register an onWake callback that tears down the debugger, then request a hold. Acquiring the hold synchronously wakes the transport after it has installed the hold but before returning its handle. Disposal sees the agent's hold as null, and the resumed command assigns the handle after disposal. The clock remains held and subsequent disposal and send calls cannot free it.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: function
- cause: hold acquisition commits after synchronous teardown
- confidence: sure

## A seek is acknowledged with the pre-seek clock reading
- where: packages/panel/src/agent.ts:303 (send)
- scenario: Scrub a running held mix when a watched frame is pending. The agent sets the new sequence number, then Hold.seek flushes the pending frame before moving the clock. The agent's onFrame emits the old clock time tagged with the new sequence, which a remote panel can interpret as the finished seek and briefly snap its scrubber back before the actual result arrives.
- evidence: read
- severity: low
- fix: packages/panel/src/agent.ts
- size: line
- cause: seek sequence advances before the seek completes
- confidence: sure

## One subscriber can change the mixes or subjects delivered to another
- where: packages/panel/src/agent.ts:81 (emit)
- scenario: Two consumers subscribe to the same documented Source. The first sorts a subject update in place by label or a mix update by name for its own display. The next consumer receives that sorted order instead of the order the agent emitted, whereas a voices update is copied separately for each subscriber.
- evidence: read
- severity: low
- fix: packages/panel/src/agent.ts
- size: function
- cause: mutable event payloads are shared across subscribers
- confidence: sure

## Bounds are drawn as two-dimensional circles regardless of the plot's axis count
- where: packages/panel/src/agent.ts:35 (ringOf)
- scenario: Use the `plot(all, xs, { axes: 1, cell: 120 })` pattern from the signal guide with an around weight of { x: 50, r: 10 }. The engine defines this bound as an interval from 40 to 60. The agent marks it as a circle and overlays a disk centered at (50, 0). In a three-axis plot, the same conversion drops the ball's Z coordinate, so the screen callback cannot project the bound at its actual depth.
- evidence: read
- severity: low
- fix: packages/panel/src/agent.ts, packages/panel/src/circles.ts
- size: design
- cause: ball visualization assumes two position axes
- confidence: sure

## Files read

packages/panel/src/agent.ts
packages/panel/src/circles.ts
packages/panel/src/ids.ts
packages/panel/src/offer.ts
packages/panel/src/outline.ts
packages/panel/src/picking.ts

<!-- done: 8 findings, files read: 6 -->
