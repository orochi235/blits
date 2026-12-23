## A rebuilt mix can take over after the viewer selects a different mix
- where: packages/panel/src/agent.ts:343 (send)
- scenario: Close a held named mix, recreate it synchronously, and select another mix from a mixes-event subscriber before the queued adoption runs. Adoption selects and holds the rebuilt mix anyway, replacing the explicit selection.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: selection does not cancel pending hold adoption
- confidence: sure

## Resuming during a rebuild does not cancel the pending hold
- where: packages/panel/src/agent.ts:349 (send)
- scenario: Once the held mix has closed and the agent has published its cleared selection, send the resume command before the queued adoption runs. Resume clears the current hold, which is already null, and the replacement is held as soon as adoption runs.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: release ignores a pending hold
- confidence: sure

## An initial subscription keeps delivering events after disposal
- where: packages/panel/src/agent.ts:512 (subscribe)
- scenario: Dispose an existing agent from the initial mixes callback of a new subscription. The same subscription still receives picked, hold, circles, arming, samples, subjects, voices and marks after dispose returned.
- evidence: read
- severity: low
- fix:
- size: function
- cause: initial delivery bypasses subscription membership checks
- confidence: sure

## Switching away from a hold can install a watcher after disposal
- where: packages/panel/src/agent.ts:283 (pickMix)
- scenario: Select a mix on another clock while the current mix is held at rate zero. If the held mix's onWake listener disposes the agent when free wakes it, pickMix resumes after disposal, sets the selection and installs a new watcher on the destination. A subsequent dispose returns early and leaves that watcher installed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: selection continues after synchronous wake callbacks
- confidence: sure

## Resume sent from an acquisition wake is lost
- where: packages/panel/src/agent.ts:272 (takeHold)
- scenario: A mix onWake listener sends hold off when acquiring the hold wakes it. The resume command sees hold still null and returns, then takeHold installs the acquired handle and publishes held.
- evidence: read
- severity: low
- fix:
- size: function
- cause: acquisition has no cancellation state while entry.hold runs
- confidence: sure

## A vanished subject remains selected after the subject list refreshes
- where: packages/panel/src/agent.ts:237 (sendSubjects)
- scenario: Select a DOM subject, then drop it from a long-lived mix and remove it from the page. Once the mix stops listing it, the refresh removes its row but leaves its selection live and keeps a strong reference to the detached element until the user selects something else or closes the panel.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: list refresh never reconciles the current selection
- confidence: sure

## Page hover highlights stop following animated subjects under a stationary pointer
- where: packages/panel/src/picking.ts:63 (hoveredPage)
- scenario: Arm picking over a moving DOM subject and stop moving the pointer. While the subject moves within the area under the pointer, its bounding box moves but the highlight stays at its last pointer event location until a scroll, resize or pointer event. A subject hovered from a panel row already follows its layout every frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the layout animation callback only follows row hover
- confidence: sure

## An outline callback can leave an overlay behind after disposal
- where: packages/panel/src/picking.ts:24 (redraw)
- scenario: An app tears down the agent during its custom outline callback and returns the rectangle it just computed. Disposal clears the outline, but the original redraw then uses the returned rectangle to create the fixed overlay again, with no future cleanup.
- evidence: read
- severity: low
- fix: packages/panel/src/agent.ts
- size: function
- cause: drawing commits a callback result after its selection was cleared
- confidence: sure

## A perspective screen projection draws the wrong bounded region
- where: packages/panel/src/circles.ts:48 (Circles.draw)
- scenario: Use a screen callback that projects a circle on a tilted plane in a perspective camera. The two sides of the circle along the axis of tilt project to different distances from the projected center. The overlay mirrors the positive radius through that center, so the opposite edge is drawn at the wrong point even though the callback maps that point correctly.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the point projection is treated as an affine transform
- confidence: sure

## Files read
packages/panel/src/agent.ts
packages/panel/src/circles.ts
packages/panel/src/offer.ts
packages/panel/src/outline.ts
packages/panel/src/picking.ts

<!-- done: 9 findings, files read: 5 -->
