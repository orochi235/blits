## A pending rebuild can override a later mix selection
- where: packages/panel/src/agent.ts:409 (adopt)
- scenario: A held mix closes, queues adoption of a same-name replacement, and a subscriber selects a different live mix before the microtask runs. Adoption switches back to the replacement and holds it, overriding the newer selection.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: function
- cause: explicit selection leaves pending adoption valid
- confidence: sure

## Releasing a hold during a mix switch can install a watcher after disposal
- where: packages/panel/src/agent.ts:283 (pickMix)
- scenario: Select a mix on another clock while holding a paused mix. Freeing the hold runs the old mix's wake listeners synchronously. If the host disposes the agent in a wake listener, disposal removes the old watcher, then the interrupted switch resumes and installs a new one that subsequent disposal calls never remove.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: function
- cause: mix switch resumes across a reentrant hold release
- confidence: sure

## A delayed outline command can highlight a subject from the previous mix
- where: packages/panel/src/agent.ts:396 (send)
- scenario: Hover a subject row for mix A and deliver its outline command after switching to mix B. While A remains live, its subject ID remains in the global ID table and the command draws its outline, even though the row belongs to a mix that is no longer selected.
- evidence: read
- severity: low
- fix: packages/panel/src/agent.ts
- size: line
- cause: outline command checks global identity without checking the selected mix
- confidence: sure

## Page-pick hover leaves the outline behind when the subject moves
- where: packages/panel/src/picking.ts:35 (follow)
- scenario: Arm page picking and move over an animated subject, then hold the pointer still while the subject moves away. The page hover draws once and updates only on pointer or layout events. The box stays at the old coordinates, even if clicking the same point now misses or picks a different subject.
- evidence: read
- severity: medium
- fix: packages/panel/src/picking.ts
- size: function
- cause: frame tracking covers row hover only
- confidence: sure

## Circle outlines misrepresent a non-affine screen mapping
- where: packages/panel/src/circles.ts:22 (draw)
- scenario: An app supplies a Screen function for a canvas that uses logarithmic horizontal coordinates, mapping positive x to log(x). A circle centered at x = 10 with radius 5 should reach log(5) on the left and log(15) on the right. The ellipse reflects the sampled right edge around log(10), placing the left edge at log(100/15).
- evidence: read
- severity: low
- fix: packages/panel/src/circles.ts
- size: function
- cause: unrestricted point mapping is treated as affine
- confidence: sure

## A throwing mix-list subscriber prevents the agent from handling a mix closure
- where: packages/panel/src/agent.ts:448 (offRegistry callback)
- scenario: Hold the selected mix on a shared transport and subscribe with a callback that throws on the next mix-list update. Close the selected mix while another member remains. The registry catches the callback failure, but the agent never reaches its closure handling. The old ID stays selected and the surviving mix is left held without being selected.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: function
- cause: observer notification interrupts registry reconciliation
- confidence: sure

## Circle overlays stay at old viewport coordinates when the app stops producing frames
- where: packages/panel/src/agent.ts:207 (drawCircles)
- scenario: Show the circles for a bounded mix with a screen callback that adds the canvas's client offset. Stop syncing the mix and scroll the page. The canvas moves while the fixed SVG retains its previous positions until another mix frame or panel action redraws it.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts, packages/panel/src/circles.ts
- size: function
- cause: overlay redraw has no viewport-change trigger
- confidence: sure

## Files read

packages/panel/src/agent.ts
packages/panel/src/circles.ts
packages/panel/src/offer.ts
packages/panel/src/outline.ts
packages/panel/src/picking.ts

<!-- done: 7 findings, files read: 5 -->
