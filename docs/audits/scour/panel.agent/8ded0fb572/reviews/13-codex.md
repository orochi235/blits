## Switching away and back during hold acquisition bypasses release
- where: packages/panel/src/agent.ts:332 (takeHold)
- scenario: Hold a mix whose onWake listener selects another mix and then selects the original mix again. The final ID matches the original, so the handle is installed even though the intermediate selection left its clock and should have canceled the acquisition. The same switch after acquisition frees the hold.
- evidence: read
- severity: low
- fix:
- size: function
- cause: acquisition checks the final mix ID rather than invalidating when a selection leaves the clock
- confidence: sure

## A subject label can leave subscribers with a subject list for the wrong mix
- where: packages/panel/src/agent.ts:282 (sendSubjects)
- scenario: While the 500 ms refresh is labeling mix A, A's labelOf selects mix B through the agent. The nested pick queues B's selection and subject list, then the outer refresh queues A's list after them. The panel displays A's rows for B until a later refresh.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: subject refresh guards disposal but accepts results after a reentrant selection
- confidence: sure

## A discontinuous screen mapping draws strokes across the gap
- where: packages/panel/src/circles.ts:65 (outlineOf)
- scenario: Enable circles with the existing circles test's screen mapping that adds 5000 px to x on one side of x = 13. At each crossing, subdivision reaches its cap with three finite points, then the fallback draws an L across the 5000 px discontinuity. The boundary should break across the gap.
- evidence: read
- severity: low
- fix:
- size: design
- cause: the subdivision limit treats every finite discontinuity as a drawable segment
- confidence: sure

## Circle availability follows the ball's fields instead of the plotted axes
- where: packages/panel/src/agent.ts:40 (ringOf)
- scenario: With ordinary two-axis plot data, give an around voice the documented ball shape { x: 10, r: 5 }. The engine uses y = 0, but the panel omits the indicator and the circle. Conversely, with three-axis plot data, { x: 10, y: 20, r: 5 } is a sphere centered at z = 0, but the panel reports a drawable circle.
- evidence: read
- severity: medium
- fix: src/types/watch.ts, src/engine/mix/debug/watch.ts
- size: design
- cause: the watch data omits plot dimensionality and the panel infers it from optional coordinates
- confidence: sure

## A dropped selection still controls its former transport
- where: packages/panel/src/agent.ts:127 (holdInfo)
- scenario: Hold mix A on a shared transport with B, then call transport.drop(A) and leave A open. A stays listed and its own clock stops. The agent still says A is held and sends Step to the shared transport, advancing B while the chosen mix stays stopped. The panel should distinguish the selected stopped mix from the clock it can control.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: held state follows the stored handle without checking whether the current mix still belongs to it
- confidence: sure

## A mix switch can leave the previous mix's independent clock held
- where: packages/panel/src/agent.ts:350 (pickMix)
- scenario: While A is held, select B on a different transport. During A's release, a one-shot onWake listener sends Hold on. The command still sees A as selected and acquires it again. The outer pick installs B and reports it as held, so B's Step now moves A. Selection and the retained hold should agree.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the switch checks the original handle once before a reentrant free
- confidence: sure

## A subscriber can finish opening with another mix's subject list
- where: packages/panel/src/agent.ts:644 (subscribe)
- scenario: Subscribe while A is selected and its labelOf selects B on that invocation. The opening snapshot has already queued A's picked event. Labeling then queues B's pick and subject list, after which the snapshot queues A's subjects. The new subscriber finishes with B selected and A's rows.
- evidence: read
- severity: low
- fix: packages/panel/src/delivery.ts
- size: design
- cause: snapshot events and changes raised during snapshot collection share an interleaved queue
- confidence: sure

## Labeling subjects can reannounce an arm that has already ended
- where: packages/panel/src/agent.ts:411 (arming hook)
- scenario: Arm picking while the selected mix's labelOf sends Arm off. The nested disarm removes the listeners and queues arming false. The outer hook then queues arming true. The UI ends up showing an armed picker with no page click listener.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the arm event is sent after a reentrant label callback without checking the current arm
- confidence: sure

## A stopped frame loop can leave the plan and circles stale after host edits
- where: packages/panel/src/agent.ts:582 (agent refresh timer)
- scenario: On a paused page, enable circles and cue a new bounded voice without syncing or reading another frame. The subject poll can show the new voice's subjects, but it never sends the new voice or its marks. The overlay redraws every animation frame and still skips the new voice because its bound has never been loaded into named. The panel should show cues made while the clock stands still.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: periodic refresh only updates subjects and the circle loop depends on the frame-driven voice cache
- confidence: sure

## A partly visible ring can disappear at the camera plane
- where: packages/panel/src/circles.ts:62 (outlineOf)
- scenario: In a perspective screen mapping that returns non-finite coordinates behind the camera, rotate a ring so its nearest point falls between adjacent initial test angles. Move it just across the camera plane so only a short arc between those angles is in front. Every coarse endpoint and midpoint can be behind the camera, so subdivision stops and omits the visible arc.
- evidence: read
- severity: low
- fix:
- size: design
- cause: three invisible samples are taken as proof that the whole arc is invisible
- confidence: sure

## A screen callback that reuses its result collapses ring geometry
- where: packages/panel/src/circles.ts:47 (outlineOf)
- scenario: Supply a Screen callback that projects into one reusable { x, y } output object and returns it each time. The endpoint and midpoint samples all alias that object. By the time the chord is tested, all three contain the midpoint, so curved segments are accepted as zero-error chords and the path misses the projected boundary.
- evidence: read
- severity: low
- fix:
- size: line
- cause: projected samples retain mutable callback results instead of their coordinates
- confidence: sure

## A throwing label can arm the page without telling the panel
- where: packages/panel/src/agent.ts:411 (arming hook)
- scenario: After setup, a selected mix's labelOf throws on the subject refresh triggered by Arm on. Picking already installed its capture listeners, but the throw skips the arming event. The UI can still show an unarmed picker while the page intercepts the next click.
- evidence: read
- severity: low
- fix:
- size: function
- cause: publishing the arm depends on a fallible subject refresh performed after the listeners are installed
- confidence: sure

## Files read

packages/panel/src/agent.ts
packages/panel/src/circles.ts
packages/panel/src/index.ts
packages/panel/src/mount.tsx
packages/panel/src/offer.ts
packages/panel/src/styles.ts

<!-- done: 12 findings, files read: 6 -->
