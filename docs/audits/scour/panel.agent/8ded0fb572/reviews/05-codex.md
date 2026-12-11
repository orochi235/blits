## A fresh subscriber gets the selected subject without its history
- where: packages/panel/src/agent.ts:373 (subscribe)
- scenario: Select a subject on a mix with history, pause the mix, then attach a new panel to the same agent through the documented Source interface → it gets the selected subject and its marks and voices, but gets no samples, so the plot is empty even though selecting that same subject again can backfill it immediately.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the initial snapshot omits the sample reset and backfill sent by pickSubject
- confidence: sure

## A rotated screen projection draws the wrong bounds
- where: packages/panel/src/circles.ts:53 (Circles.draw)
- scenario: Use the documented screen callback to map plot coordinates to a rotated, nonuniformly scaled canvas. With screen(x, y) returning { x: -3 * y, y: 2 * x }, a circle of radius 10 should extend 30 px horizontally and 20 px vertically → the overlay extends 20 px horizontally and 30 px vertically.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: only the lengths of the projected axes survive, while the ellipse uses the original axis directions
- confidence: sure

## Disposing from a registry notification can install a new watcher
- where: packages/panel/src/agent.ts:327 (registry listener)
- scenario: Create an agent with no mixes, subscribe to its mix list, and dispose the agent when the first mix appears → sendMixes calls the subscriber, disposal removes the registry listener and finds no watcher to remove, then the original notification resumes and pickOnly attaches a watcher to the new mix. The disposed agent keeps processing frames and repeated disposal cannot remove the watcher.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: registry handling continues after a subscriber disposes the agent
- confidence: sure

## A seek can acknowledge its sequence with the pre-seek time
- where: packages/panel/src/agent.ts:302 (send)
- scenario: Scrub a held mix with a frame pending across the DevTools wire → the agent advances the acknowledged sequence before calling Hold.seek, which first flushes pending frames. The frame handler publishes the new sequence with the old clock reading, so the remote scrub bar can accept the old time and snap back if it draws before the post-seek reading arrives.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the seek sequence is advanced before a synchronous pre-seek flush
- confidence: sure

## A registered slotted child loses page picking to a registered shadow ancestor
- where: packages/panel/src/picking.ts:45 (at)
- scenario: Register a light-DOM button and the shadow-root wrapper containing its slot as two subjects, then arm picking and click the button → the composed-path scan skips the button because its root is the document and chooses the wrapper before ordinary client hit testing can see the button.
- evidence: read
- severity: low
- fix:
- size: function
- cause: shadow-root filtering changes the precedence of subjects on the event path
- confidence: sure

## Custom picking cannot select an undefined subject
- where: packages/panel/src/picking.ts:39 (at)
- scenario: Use the undefined subject already supported by the agent's list-selection test, with a custom scene picker returning that subject when its geometry is hit → the page skips the custom result, leaving the subject unselected even though list selection works.
- evidence: read
- severity: low
- fix: packages/panel/src/agent.ts, packages/panel/src/offer.ts
- size: design
- cause: the picker uses a valid subject value as its no-hit sentinel
- confidence: sure

## Disposal during hold acquisition can leave the page clock paused
- where: packages/panel/src/agent.ts:286 (send)
- scenario: Integrate the documented agent with a mix and have the host tear down its panel from an onWake callback. Press Hold → acquiring the hold wakes the mix synchronously, so disposal runs before the handle is assigned to the agent's hold variable. Disposal has no hold to free, and the already-disposed agent retains the returned handle without a usable release command.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the returned handle is committed after reentrant disposal
- confidence: sure

## Files read

packages/panel/src/agent.ts
packages/panel/src/circles.ts
packages/panel/src/ids.ts
packages/panel/src/offer.ts
packages/panel/src/outline.ts
packages/panel/src/picking.ts

<!-- done: 7 findings, files read: 6 -->
