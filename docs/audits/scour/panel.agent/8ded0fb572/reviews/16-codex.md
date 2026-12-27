## A screen mapper that reuses its output point collapses the circle
- where: packages/panel/src/circles.ts:47 (outlineOf)
- scenario: Supply a screen mapper that updates and returns one scratch point for each projection. Each midpoint call overwrites both saved endpoints, so the path compares each point to itself and joins midpoint samples instead of tracing the projected boundary.
- evidence: read
- severity: medium
- fix: packages/panel/src/circles.ts
- size: line
- cause: retained mutable projection results
- confidence: sure

## A visible arc can disappear when it falls between the initial projection samples
- where: packages/panel/src/circles.ts:62 (outlineOf)
- scenario: A screen mapper returns nonfinite coordinates behind a camera. A circle nearly tangent to the camera's clipping plane can have a visible arc centered between an initial endpoint and midpoint, with all three samples behind the plane. The code rejects that entire interval without subdivision, so even a visible arc enlarged by perspective can disappear.
- evidence: read
- severity: low
- fix: packages/panel/src/circles.ts
- size: function
- cause: invisible samples treated as proof of an invisible interval
- confidence: sure

## A subject-list refresh can publish the old mix's rows after a mix switch
- where: packages/panel/src/agent.ts:283 (sendSubjects)
- scenario: Mix A's labelOf sends a mix command selecting B during the periodic refresh. The nested command sends B's selection and rows. The outer refresh then sends A's rows, leaving B selected with A's subject IDs until a later refresh.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: line
- cause: selection not revalidated after labeling
- confidence: sure

## A new subscriber can receive a snapshot that combines two mixes
- where: packages/panel/src/agent.ts:644 (subscribe)
- scenario: During the opening snapshot for A, A's labelOf switches the agent to B. The nested switch queues B's snapshot events. The opening snapshot then queues A's subjects and marks after those events, and reads B's voices. The new subscriber ends up with B selected and A's rows and marks, while existing subscribers receive the coherent switch.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: function
- cause: snapshot assembled across a reentrant selection change
- confidence: sure

## A named viewer can cancel an arm it did not create
- where: packages/panel/src/agent.ts:430 (armFor)
- scenario: A caller uses the supported untagged arm-on command. A different panel then sends a tagged arm-off during cleanup. The agent treats the missing owner as matching the tagged viewer and disarms page picking, although a tagged off should affect only the arm from that viewer.
- evidence: read
- severity: low
- fix: packages/panel/src/agent.ts
- size: line
- cause: missing owner treated as matching any viewer
- confidence: sure

## Turning on circles leaves animation frames and overlay observers running after the last circle disappears
- where: packages/panel/src/agent.ts:231 (follow)
- scenario: Enable circles for a bounded voice, let that voice finish and leave the list, then let the app's animation go idle. The panel keeps requesting animation frames and opening or retaining an empty overlay until circles are turned off or the mix is closed.
- evidence: read
- severity: low
- fix: packages/panel/src/agent.ts
- size: function
- cause: overlay lifetime keyed to selection instead of drawable rings
- confidence: sure

## An idle panel can continue to report an external hold after it was freed
- where: packages/panel/src/agent.ts:583 (agent)
- scenario: On a synchronized mix that the app is no longer syncing, hold the clock through one agent and open another. The second subscriber reads elsewhere. Free it through the first agent. With no app frames or registry changes, the second panel keeps showing that the clock is held elsewhere indefinitely, even though it polls subjects twice a second.
- evidence: read
- severity: low
- fix: packages/panel/src/agent.ts
- size: function
- cause: hold state refreshed only by frames and local commands
- confidence: sure

## A hold is lost when the selected mix closes during acquisition and a sibling remains
- where: packages/panel/src/agent.ts:332 (takeHold)
- scenario: Two listed mixes share a transport. The selected mix's onWake closes itself as the panel acquires a hold. The registry handler sees only the acquiring marker, so it cannot select a surviving sibling on the held clock. The hold returns, fails the selected-ID check and is freed, leaving the sibling playing despite the hold request.
- evidence: read
- severity: low
- fix: packages/panel/src/agent.ts
- size: design
- cause: acquiring state lacks the clock membership needed for replacement
- confidence: sure

## The history option promises coverage for new mixes on an existing transport
- where: packages/panel/src/mount.tsx:11 (MountOptions)
- scenario: Create a transport with no history, mount the panel with history set to 5000, then create a mix on that transport with no history of its own. The new mix still cannot scrub back, even though the option describes a default for every mix made after mounting. The engine fixes history when the transport is made.
- evidence: read
- severity: low
- fix: packages/panel/src/mount.tsx
- size: line
- cause: option documentation omits transport ownership of history
- confidence: sure

## The page can report that picking is armed after a callback disarmed it
- where: packages/panel/src/agent.ts:412 (arming hook)
- scenario: Turn picking on while the selected mix's labelOf sends an arm-off command during the refresh that accompanies arming. The disarm removes the document listeners and queues arming false. The outer hook then queues arming true, leaving the pick button on even though page clicks no longer pick subjects.
- evidence: read
- severity: low
- fix: packages/panel/src/agent.ts
- size: function
- cause: arm event emitted after a reentrant callback without revalidation
- confidence: sure

## Files read

packages/panel/src/agent.ts
packages/panel/src/circles.ts
packages/panel/src/index.ts
packages/panel/src/mount.tsx
packages/panel/src/offer.ts
packages/panel/src/styles.ts

<!-- done: 10 findings, files read: 6 -->
