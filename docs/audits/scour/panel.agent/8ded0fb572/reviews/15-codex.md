## A label callback can publish the previous mix’s subjects after switching mixes
- where: packages/panel/src/agent.ts:282 (sendSubjects)
- scenario: With A selected, the periodic subject refresh calls A’s `labelOf`. The app selects B from that callback, as mix selection already accounts for elsewhere in the agent. The nested pick sends B’s subjects, then the outer refresh sends A’s subjects under B’s selection. Clicking an A-only entry cannot select it on B. The refresh should discard the list made for the superseded pick.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: no pick-generation check after labeling
- confidence: sure

## A new subscriber can receive an old mix’s snapshot fields after a newer pick
- where: packages/panel/src/agent.ts:644 (subscribe)
- scenario: B is selected by A’s `labelOf` during subscription while A is picked. The subscriber is already registered, so the nested selection queues B’s events for it. The outer snapshot then queues A’s subject list and marks after those events, with B’s voices. Subscribers should open on one coherent selection and receive later changes after it.
- evidence: read
- severity: medium
- fix: packages/panel/src/delivery.ts
- size: design
- cause: subscription snapshot interleaves with reentrant events
- confidence: sure

## The destination subject list can predate the clock release that changes it
- where: packages/panel/src/agent.ts:348 (pickMix)
- scenario: Hold A, then switch to B. A’s documented `onWake` fires on release and cues a new subject on B. The switch already prepared B’s subject list before releasing A, so it publishes a list missing the new subject even though ownership is rebuilt from the updated mix. The selection should publish B’s current subjects.
- evidence: read
- severity: low
- fix:
- size: function
- cause: subject snapshot taken before releasing the old hold
- confidence: sure

## Circle projection collapses when the screen callback reuses an output point
- where: packages/panel/src/circles.ts:48 (outlineOf)
- scenario: A canvas app returning a reusable coordinate object from its `screen` callback, as in a scratch-vector projection, overwrites the endpoint and midpoint objects on each call. The chord test sees identical points and draws a broken polygon of zero-length strokes instead of a circle. Each sampled point should retain its coordinates.
- evidence: read
- severity: low
- fix:
- size: line
- cause: projected points retained by reference
- confidence: sure

## Circle eligibility comes from the ball fields instead of the plotted axes
- where: packages/panel/src/agent.ts:40 (ringOf)
- scenario: On a default two-axis plot, cue an `around` weight with `{ x: 10, r: 5 }`. The engine treats the omitted y as zero, so the voice covers a disk centered at (10, 0). The panel reports no drawable circle. Adding an unused z field also hides a valid two-axis disk, and supplying y on a three-axis plot can make a sphere appear as a circle. The panel should use the engine’s dimensionality and defaults.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts, src/types/watch.ts
- size: design
- cause: dimensions inferred from optional coordinates
- confidence: sure

## A short ramp to zero leaves the step button enabled for an unreachable interval
- where: packages/panel/src/agent.ts:142 (holdInfo)
- scenario: On a synced mix without a tape, ramp from rate 1 to zero over 10 ms and take the hold before the ramp completes. The standard 16.7 ms step lies beyond where the underlying clock stops. The agent advertises `canStep` because the rate is nonzero or ramping, then swallows the engine’s refusal and the step button does nothing. Availability should reflect whether that step is reachable.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/hold.ts, src/types/watch.ts
- size: design
- cause: clock state used as a proxy for step reachability
- confidence: sure

## Circle clipping can drop an entire visible arc
- where: packages/panel/src/circles.ts:62 (outlineOf)
- scenario: A canvas projection uses nonfinite coordinates for points outside the viewport. Near a viewport corner the circle has a short visible arc that falls between two of the initial endpoint and midpoint samples. All three samples for that subdivision are invisible, so the algorithm does no further sampling there and the visible arc disappears. An all-invisible sample triplet does not establish that the arc between the samples is invisible.
- evidence: read
- severity: low
- fix:
- size: design
- cause: early rejection from sparse visibility samples
- confidence: sure

## Switching mixes leaves the previous subject’s outline active
- where: packages/panel/src/agent.ts:359 (pickMix)
- scenario: A source viewer outlines a subject on A, then selects B through the mix command. The command clears the sampled subject but leaves the row overlay registered with picking. With no new pointer event or outline command, the old box can keep redrawing over A even though `subjectOf` would now reject A’s ID. A mix switch should retire row outlines that do not belong to the new selection.
- evidence: read
- severity: low
- fix: packages/panel/src/picking.ts
- size: function
- cause: mix selection does not invalidate row outlines
- confidence: sure

## Files read

packages/panel/src/agent.ts
packages/panel/src/circles.ts
packages/panel/src/index.ts
packages/panel/src/mount.tsx
packages/panel/src/offer.ts
packages/panel/src/styles.ts

<!-- done: 8 findings, files read: 6 -->
