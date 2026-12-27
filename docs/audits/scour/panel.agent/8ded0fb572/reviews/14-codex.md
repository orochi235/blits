## A remapped circle draws a bridge across a screen seam
- where: packages/panel/src/circles.ts:58 (outlineOf)
- scenario: Enable circles with the finite screen mapping in the existing jump test, which shifts points beyond x = 13 by 5000 px → an arc straddling the seam emits a long stroke across the space between the two pieces. The overlay should break at the seam.
- evidence: read
- severity: low
- fix: packages/panel/test/circles.test.ts
- size: function
- cause: finite endpoints accepted across a discontinuity
- confidence: sure

## Circle tracing can skip the entire visible portion of a clipped ring
- where: packages/panel/src/circles.ts:62 (outlineOf)
- scenario: A camera mapping puts clipped points at non-finite coordinates, as in the existing behind-camera test. As the camera moves, only a narrow arc near the clipping plane remains visible, lying between the initial endpoints and midpoint → the arc is discarded even though it has visible points.
- evidence: read
- severity: low
- fix: packages/panel/test/circles.test.ts
- size: function
- cause: three clipped samples terminate subdivision
- confidence: sure

## A periodic subject refresh can replace the new mix's list with the old one
- where: packages/panel/src/agent.ts:283 (sendSubjects)
- scenario: While labeling a subject during the periodic refresh, the app switches the agent from mix A to mix B → the nested pick sends B's subjects, then the outer refresh sends A's subjects under B. Clicking those rows fails against B.
- evidence: read
- severity: medium
- size: function
- cause: subject refresh only checks disposal after calling labelOf
- confidence: sure

## A switch made during a snapshot can leave a new subscriber with the old mix's subjects
- where: packages/panel/src/agent.ts:644 (subscribe)
- scenario: A new viewer subscribes while A is selected, and A's labelOf switches the selection to B → the subscriber gets B's pick and subjects from the nested command, then the rest of its opening snapshot sends A's subjects and marks over B's. The next subject refresh can suppress B's list as already sent.
- evidence: read
- severity: medium
- fix: packages/panel/src/delivery.ts
- size: design
- cause: snapshot spans a reentrant mutation and is queued in pieces
- confidence: sure

## A read can send a sample from the old subject after the new subject's reset
- where: packages/panel/src/agent.ts:296 (onFrame)
- scenario: The host omits a channel read and a patch called by the panel's fallback read switches the panel to another subject → the nested pick resets the plot and then the frame handler appends the old subject's sample to the new subject's plot.
- evidence: read
- severity: medium
- size: function
- cause: frame output is not tied to the selection it sampled
- confidence: sure

## A disarm during labeling can leave viewers showing picking as armed
- where: packages/panel/src/agent.ts:412 (arming hook)
- scenario: The app's labelOf sends an arm-off command during the subject refresh triggered by arming → the nested command removes the picking listeners and emits off, then the outer hook emits on. The panel's next click no longer picks a subject.
- evidence: read
- severity: medium
- fix: packages/panel/src/picking.ts
- size: function
- cause: arm acknowledgment emitted after a reentrant callback without validating the arm
- confidence: sure

## Disposing from an inspected read can strand a held clock
- where: packages/panel/src/agent.ts:310 (freeHold)
- scenario: A patch invoked by the panel's own read tears down the panel and calls dispose while its clock is held → free refuses inside the read, after the agent has discarded its handle. Disposal clears the other hooks, and subsequent disposal is a no-op, so the engine keeps holding the clock.
- evidence: read
- severity: medium
- size: design
- cause: the hold is forgotten before a refused release
- confidence: sure

## A circle mapping error can stop a rebuilt mix from regaining its hold
- where: packages/panel/src/agent.ts:517 (adopt)
- scenario: Hold a named mix with circles on and rebuild it while another mix is listed. The replacement has a bounded voice by the adoption microtask and the app's screen callback throws while drawing it → pickMix selects the replacement but exits through the drawing error before takeHold, and the pending hold expires. The replacement should regain the hold independently of the overlay drawing.
- evidence: read
- severity: medium
- size: function
- cause: hold transfer depends on successful overlay drawing
- confidence: sure

## Circles keep scheduling frames after the last ring disappears
- where: packages/panel/src/agent.ts:231 (follow)
- scenario: Turn circles on for a short bounded voice, let it finish, and pause or leave the now-inert mix selected → the agent schedules a frame on every refresh and draws an empty overlay. The loop's stated lifetime is while something is drawn or hovered.
- evidence: read
- severity: medium
- fix: packages/panel/src/circles.ts
- size: function
- cause: frame scheduling tracks the toggle instead of drawable rings
- confidence: sure

## A mix dropped from a held transport still appears to follow that clock
- where: packages/panel/src/agent.ts:131 (holdInfo)
- scenario: Hold a mix on a shared transport and have the app drop it while leaving it listed → the panel reports the running transport's time alongside the dropped mix's frozen sample time. A grid change also targets the detached mix through the hold and silently fails because it is no longer a member.
- evidence: read
- severity: medium
- size: design
- cause: selected mix and held clock membership checked only on mix picks and closures
- confidence: sure

## A second panel can keep a stale clock ownership display on a paused mix
- where: packages/panel/src/agent.ts:165 (sendHold)
- scenario: Two agents inspect a synced mix without a running frame loop. The first holds it, the second tries to hold and shows held elsewhere, then the first releases it → the second stays in held elsewhere indefinitely even though the mix is free. The periodic refresh only resends subjects.
- evidence: read
- severity: low
- size: function
- cause: ownership changes are sent only by the commanding agent or on mix frames
- confidence: sure

## A screen mapper that reuses its output collapses rings into a point
- where: packages/panel/src/circles.ts:47 (outlineOf)
- scenario: Supply a mapper that fills and returns the same point object for every projection, as a canvas adapter can do to avoid allocating on every sample → the stored endpoints and midpoint alias the latest result, so flatness tests see zero deviation and the path loses its circle. Each returned coordinate should be read at the time the mapper returns.
- evidence: read
- severity: low
- size: line
- cause: mutable callback results kept across calls
- confidence: sure

## Mount's history guarantee omits mixes on existing transports
- where: packages/panel/src/mount.tsx:11 (MountOptions.history)
- scenario: Make a shared transport without history, mount the panel, and then add a mix to that transport → the new mix inherits the transport's lack of history despite the option describing every subsequently made mix with no history of its own. Calling mount before making the mixes, as instructed, still leaves scrubbing unavailable.
- evidence: read
- severity: low
- fix: packages/panel/README.md
- size: line
- cause: documentation omits the transport creation order
- confidence: sure

## The panel enables a step that the clock cannot reach
- where: packages/panel/src/agent.ts:142 (holdInfo)
- scenario: Ramp a mix without a tape down to zero and hold it near the end of the ramp, with less than one grid interval of mix time left → the panel enables the step button because the mix is still ramping. The engine refuses that interval because the target is unreachable, and the agent swallows the refusal.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/hold.ts, src/types/watch.ts, packages/panel/src/ui/Clock.tsx
- size: design
- cause: step availability substitutes rate and ramp presence for engine reachability
- confidence: sure

## Files read

packages/panel/src/agent.ts
packages/panel/src/circles.ts
packages/panel/src/index.ts
packages/panel/src/mount.tsx
packages/panel/src/offer.ts
packages/panel/src/styles.ts

<!-- done: 14 findings, files read: 6 -->
