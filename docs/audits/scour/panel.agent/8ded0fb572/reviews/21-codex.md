## A reentrant circle toggle reports the opposite of the overlay state
- where: packages/panel/src/agent.ts:325 (circle)
- scenario: With a subject picked, turn circles on. A weight callback evaluated by sendVoices turns circles off once through the same agent. The inner command clears the overlay and publishes off, then the outer command publishes on from its original argument. The panel ends up showing circles as enabled while the overlay remains disabled.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: toggle event emitted after reentrant callbacks
- confidence: sure

## A screen callback that changes selection can erase the new mix’s circles
- where: packages/panel/src/agent.ts:290 (drawCircles)
- scenario: Start drawing circles for mix A. Its screen mapping selects mix B once, whose pick draws its own circles successfully, then throws for A. The catch in A's draw clears the shared overlay, including B's valid circles. A stale draw failure should leave B's overlay alone.
- evidence: read
- severity: low
- fix:
- size: function
- cause: draw cleanup has no selection guard
- confidence: sure

## The subject-owner cache can keep otherwise unreachable mixes listed forever
- where: packages/panel/src/agent.ts:349 (sendSubjects)
- scenario: An app cues an object as a subject and that object references its owning mix, as a scene object with a mix field can. Open the panel on a different mix, let it poll, then drop the app's last reference to the object and mix without closing the mix. The registry holds the mix weakly, but the agent's owners map holds the subject strongly. Each poll sees the mix still alive through the subject and keeps both again. Repeating this with rebuilt scenes can accumulate obsolete mixes until panel disposal.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: strong keys in a cross-mix ownership cache
- confidence: sure

## Restoring a hold clears the subject already selected on the replacement mix
- where: packages/panel/src/agent.ts:715 (adopt)
- scenario: Close the only listed mix while it is held, register its same-name replacement and cue a subject before yielding. The add handler has already selected the replacement. A fresh subscription in this same turn sees that subject in its opening snapshot and can select it before the adoption microtask. Adoption then picks the already-selected mix again, clearing the subject and resetting its samples even though taking the hold requires no selection change.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unconditional reselection before adoption
- confidence: sure

## A replacement created during close can miss hold restoration
- where: packages/panel/src/agent.ts:748 (offRegistry callback)
- scenario: Hold a listed mix at rate 0 on a transport with an unlisted sibling. A one-shot onWake on the sibling rebuilds the listed mix under the same name on a fresh clock when closing the original releases its orphaned hold. Unregister frees the hold before emitting gone, so the replacement's add can arrive before the agent sets wanted to pending. Nothing considers that replacement again, and it plays free despite being registered before the next frame.
- evidence: read
- severity: low
- fix:
- size: design
- cause: restoration depends on notification order rather than replacement registration
- confidence: sure

## Older held mixes can offer a step that their clock cannot reach
- where: packages/panel/src/agent.ts:186 (holdInfo)
- scenario: Inspect a copy of blits from just before Hold.canStep with a synced mix and no tape. Hold it during a ramp from rate 1 to 0 with 5 ms left and no grid. The fallback enables the 16.67 ms step because the mix is moving or ramping. That engine already refuses steps beyond where the ramp stops, and the panel catches the refusal, so pressing the enabled button does nothing.
- evidence: read
- severity: low
- fix:
- size: function
- cause: compatibility check ignores the distance left in a stopping ramp
- confidence: sure

## Freeing a dropped mix's hold can plot its last frame under another mix
- where: packages/panel/src/agent.ts:368 (onFrame)
- scenario: Hold mix A at rate 0 on a transport with a sibling, probe subject "s" on A, then drop A and sync the transport to flush its pending frame. When onFrame releases the now-mismatched hold, the sibling's onWake selects an independent mix B and selects its own subject "s". The outer frame handler then gets B from current() and accepts A's recorded probe for that subject into B's plot. The frame should be discarded after the mix changes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame ownership checked only after a reentrant hold release
- confidence: sure

## Older holds expose an enabled grid control that cannot clear the mix's own grid
- where: packages/panel/src/agent.ts:143 (gridSets)
- scenario: Inspect a copy with Hold.grid but no Hold.setGrid. Create an explicit gridless transport with one mix whose own grid is 40 ms and hold it. The one-member fallback enables the menu. Choosing no grid writes 0 to the already-gridless transport through Hold.grid, leaving the picked mix at 40 ms. The control should only be enabled if it can change the grid the mix actually uses.
- evidence: read
- severity: low
- fix:
- size: function
- cause: compatibility fallback assumes a one-member transport owns the mix's grid
- confidence: sure

## A target mix that closes during labeling clears the previous selection and hold
- where: packages/panel/src/agent.ts:514 (pickMix)
- scenario: Hold mix A and switch to mix B. B's labelOf closes B during the preliminary subject-list read, for example because its scene is being removed. The registry leaves A selected since B was never selected, but the outer pick then calls pickMix(null), clears A's subject and plot, and releases A's still-valid hold. A failed switch to B should leave the previous selection in place.
- evidence: read
- severity: low
- fix:
- size: function
- cause: a target that disappears during preparation is treated as an explicit deselection
- confidence: sure

## Files read

packages/panel/src/agent.ts
packages/panel/src/deliver.ts
packages/panel/src/step.ts

<!-- done: 9 findings, files read: 3 -->
