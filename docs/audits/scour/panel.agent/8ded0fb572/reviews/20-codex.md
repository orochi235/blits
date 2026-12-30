## A circles toggle from the screen callback can leave the button out of sync with the overlay
- where: packages/panel/src/agent.ts:325 (circle)
- scenario: Turn circles on for a bounded voice while the application's screen mapping sends a one-shot circles-off command to the same agent. The inner command clears the overlay and emits off, then the outer command emits on even though circling is now false. The final event should reflect the newer off command while still answering the outer request.
- evidence: read
- severity: medium
- size: function
- cause: toggle answer emitted after a reentrant draw using the original command value
- confidence: sure

## Switching mixes from a screen callback can paint the old mix's circles over the new ones
- where: packages/panel/src/agent.ts:290 (drawCircles)
- scenario: Show two rings on mix A, and have the documented screen mapping select mix B with two rings once while mapping A's first ring. The nested draw trims and repopulates the existing SVG for B. The outer draw resumes and writes A's paths into that same SVG, even though B is now selected. The newer selection's drawing should stand.
- evidence: read
- severity: low
- fix: packages/panel/src/circles.ts
- size: design
- cause: a draw mutates the shared overlay across calls to application code
- confidence: sure

## A seek back can erase part of the held clock's visited range
- where: packages/panel/src/agent.ts:687 (send)
- scenario: Hold a mix with a tape, advance it to a reported time, then let the host sync it farther without probing, pulling or draining the mix. Scrub back to an earlier time before the next agent poll. With no watched read for the intervening syncs, the agent first looks at the clock after seeking and the scrub bar cannot return to the latest time the hold had already reached. The seek should preserve the time the held clock stood at immediately before it moved back.
- evidence: read
- severity: medium
- size: function
- cause: the frontier is updated only while making a hold report
- confidence: sure

## A page click can consume a different viewer's newly claimed arm
- where: packages/panel/src/agent.ts:629 (armFor)
- scenario: Start a click while viewer A has armed picking. The application's custom picker synchronously sends arm-on for viewer B before returning a hit. The agent switches owners, but because the armed boolean did not change, the click sees the same generation, selects the hit and disarms B. B's newer arm should survive the click that began under A.
- evidence: read
- severity: low
- fix: packages/panel/src/picking.ts
- size: design
- cause: changing arm ownership leaves the page pick generation unchanged
- confidence: sure

## A row outline survives its subject disappearing from the selected mix
- where: packages/panel/src/agent.ts:349 (sendSubjects)
- scenario: Hover a subject listed only by a cue's subjects array, then retire that cue without switching mixes. For a viewer that leaves the hover in place and an outline hook that can still locate the subject, polling publishes the shortened list but leaves its row outline and frame loop running. The agent should drop the stale hover and fall back to a valid one or clear the overlay.
- evidence: read
- severity: low
- size: function
- cause: outline validity is refreshed on mix switches only
- confidence: sure

## Releasing a dropped mix's hold can plot its last frame under another mix
- where: packages/panel/src/agent.ts:368 (onFrame)
- scenario: Hold mix A on a shared transport with B, probe a subject listed on both, and drop A before the transport flushes that read. When the pending frame is delivered, checkHold frees the old hold. B's onWake can select B and pick the shared subject. The handler then pairs A's pending frame with B and publishes A's probed value into B's newly reset plot. It should stop handling A's frame when the mix selection changes.
- evidence: read
- severity: medium
- size: function
- cause: the frame's source selection is looked up after a reentrant hold release
- confidence: sure

## Disposing from a label callback can repopulate the disposed agent's subject IDs
- where: packages/panel/src/agent.ts:346 (subjectList)
- scenario: On an agent poll, have the selected mix's first subject label dispose the agent while later subjects include strings or numeric IDs. Dispose prunes the strong subject ID map, but the interrupted list construction then inserts IDs for the later subjects. Keeping the disposed source around keeps those subjects alive in the agent despite teardown.
- evidence: read
- severity: low
- size: function
- cause: list construction continues to store IDs after callback-driven teardown
- confidence: sure

## A page pick can overwrite a newer subject choice made during labeling
- where: packages/panel/src/agent.ts:607 (picking picked hook)
- scenario: With two subjects on the current mix, click the first subject while labelOf sends a one-shot subject command selecting the second during the click's subject-list refresh. That command emits the second subject and resets its plots, then the interrupted click selects the first and resets the plots again. The newer selection should stand, as it does for a nested mix choice.
- evidence: read
- severity: low
- size: function
- cause: the page pick checks for a superseding mix change only
- confidence: sure

## Files read

packages/panel/src/agent.ts
packages/panel/src/deliver.ts
packages/panel/src/step.ts

<!-- done: 8 findings, files read: 3 -->
