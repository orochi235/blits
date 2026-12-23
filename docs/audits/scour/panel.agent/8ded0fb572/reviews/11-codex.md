## A pending rebuild hold can override a newer panel command
- where: packages/panel/src/agent.ts:340 (send)
- scenario: An app closes the held mix and synchronously creates a same-name replacement. A local subscriber selects another mix or sends Hold off before the queued adoption runs → adopt selects and holds the replacement anyway. The newer selection or release should win.
- evidence: read
- severity: medium
- size: function
- cause: pending adoption survives explicit selection and release
- confidence: sure

## Disposing on the picked event can repopulate the subject owner cache
- where: packages/panel/src/agent.ts:296 (pickMix)
- scenario: A local subscriber disposes the agent when it receives a mix selection event → pickMix continues into sendSubjects and repopulates owners with subjects from every remaining live mix. Keeping the disposed Source then keeps those subjects alive despite dispose clearing owners.
- evidence: read
- severity: low
- size: function
- cause: synchronous callbacks can dispose during event delivery
- confidence: sure

## A throwing mixes subscriber can strand the selection on a closed mix
- where: packages/panel/src/agent.ts:448 (registry change listener)
- scenario: With the selected mix open and a subscriber that throws on the next mixes event, close that mix → sendMixes throws before the gone handler clears curId. The registry catches the listener error, so the close completes, but another sole mix cannot be auto-selected because curId still names the closed mix.
- evidence: read
- severity: low
- size: function
- cause: registry bookkeeping depends on subscriber delivery succeeding
- confidence: sure

## A page-pick outline stops following a moving subject while the pointer is still
- where: packages/panel/src/picking.ts:35 (follow)
- scenario: Arm picking and move over an animated DOM subject, then leave the pointer still as the subject moves → the outline stays at the old bounding box until pointer movement, scroll, or resize. Row hover follows the same subject every frame.
- evidence: read
- severity: medium
- size: function
- cause: frame tracking is restricted to row hover
- confidence: sure

## A projecting outline callback can restore the overlay after disposal
- where: packages/panel/src/picking.ts:24 (redraw)
- scenario: An app supplies an outline callback that unmounts its panel when the hovered scene object disappears and returns its last box → disposal clears the outline, then the outer redraw uses the returned rect and appends a new overlay after teardown.
- evidence: read
- severity: low
- size: function
- cause: callback result is applied after reentrant state replacement
- confidence: sure

## Screen mapping draws the wrong circle for a perspective view
- where: packages/panel/src/circles.ts:48 (Circles.draw)
- scenario: Use the documented screen callback to project a circle on a tilted plane through a perspective camera → the ellipse mirrors the projected positive-radius offsets around the projected center, even though the opposite edges project at different distances. The outline should follow the projected circumference.
- evidence: read
- severity: low
- size: function
- cause: three projected points assume an affine mapping
- confidence: sure

## Files read

packages/panel/src/agent.ts
packages/panel/src/circles.ts
packages/panel/src/offer.ts
packages/panel/src/outline.ts
packages/panel/src/picking.ts

<!-- done: 6 findings, files read: 5 -->
