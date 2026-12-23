## A stationary page-pick pointer leaves an outline behind an animated subject
- where: packages/panel/src/picking.ts:35 (follow)
- scenario: Arm picking over a moving Three.js subject in the live Three.js guide and hold the pointer still. The outline stays at the bounds from the last pointer event, even when that subject has moved away and another is under the pointer. The page hover needs to follow the current hit and its bounds as the scene moves.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame updates only run for row hover
- confidence: sure

## A nonlinear screen mapping draws the wrong boundary
- where: packages/panel/src/circles.ts:48 (Circles.draw)
- scenario: Supply a screen callback that projects the plotted plane through a tilted perspective camera, as the documented point-to-client-coordinate signature permits. The rendered ellipse passes through the mapped positive X and Y extrema but puts the opposite extrema at their reflections about the mapped center. Perspective does not preserve those midpoints, so the overlay disagrees with the voice boundary.
- evidence: read
- severity: low
- fix:
- size: function
- cause: three projected points are treated as an affine transform
- confidence: sure

## A rebuilt mix can take the panel back after an explicit mix selection
- where: packages/panel/src/agent.ts:283 (pickMix)
- scenario: Hold named mix A, then close it with no remaining member on its transport. Before the next animation frame, select another mix B and let the app recreate A. The queued adoption selects and holds A even though B was explicitly selected after the closure.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: an explicit selection leaves the pending rebuild hold live
- confidence: sure

## Releasing a pending rebuild hold still lets it return
- where: packages/panel/src/agent.ts:349 (send)
- scenario: A source client sends hold off in response to the selection clearing when its held mix closes. If the named mix returns before the next frame, the agent holds it anyway. The release only clears the live handle, which was already freed at closure.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: hold off leaves pending reacquisition live
- confidence: sure

## Releasing a hold during a mix switch can reinstall a watcher after disposal
- where: packages/panel/src/agent.ts:283 (pickMix)
- scenario: Hold a mix, let its transport enter held-still state, and switch to a mix on another clock. If the original mix's onWake listener disposes the agent as Hold.free wakes the transport or its members, disposal removes the existing watcher. The interrupted switch then resumes and installs a new watcher on the other mix. A later dispose is a no-op, so the new watcher remains installed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mix switch continues after a reentrant release callback
- confidence: sure

## A throwing subscriber prevents other panels from receiving state changes
- where: packages/panel/src/agent.ts:96 (emit)
- scenario: Two subscribers share an agent. The first has a rendering error when handling the new selection, and the second is healthy. A mix switch commits the selection and changes its watcher, but the first subscriber's exception aborts dispatch before the second sees the selection and also skips the ensuing sample reset and list refresh.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: subscriber exceptions escape synchronous dispatch
- confidence: sure

## A new subscriber can change the seek acknowledgment sent to other viewers
- where: packages/panel/src/agent.ts:512 (subscribe)
- scenario: After a viewer seek, subscribe and adjust the received hold event's mutable seekAck object while normalizing it for display. The initial event shares the agent's stored object, so the following hold event delivers the changed viewer or sequence to existing subscribers too.
- evidence: read
- severity: low
- fix:
- size: line
- cause: initial hold event bypasses the snapshot copy used by emit
- confidence: sure

## A throwing subject label can leave a hold on the previous clock after its selected mix closes
- where: packages/panel/src/agent.ts:448 (registry change listener)
- scenario: Hold mix A on a transport it shares with B, then close A while B has a subject whose labelOf throws, for example while its backing application record is being removed. The registry tries to select B, but pickMix computes labels before changing curId or unwatching A. The selected id remains gone and the shared clock stays held until another command repairs it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: registry recovery depends on successful subject labeling before switching
- confidence: sure

## Clicking an unrelated overlay can pick an obscured DOM subject
- where: packages/panel/src/picking.ts:78 (at)
- scenario: Open an app menu or dialog over a DOM element listed as a subject, then arm picking and click the overlay. Neither the overlay nor its ancestors owns a subject, but elementsFromPoint returns elements behind it too. The picker selects the obscured subject even though the clicked element is outside that subject's DOM subtree.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fallback traverses occluded DOM hit-test results
- confidence: sure

## Files read

packages/panel/src/agent.ts
packages/panel/src/circles.ts
packages/panel/src/offer.ts
packages/panel/src/outline.ts
packages/panel/src/picking.ts

<!-- done: 9 findings, files read: 5 -->
