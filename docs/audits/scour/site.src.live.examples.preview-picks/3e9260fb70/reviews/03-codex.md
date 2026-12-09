## Stopping the sequence leaves its lanes and slider mounted
- where: site/src/live/examples/sequence.ts:82 (sequence demo setup)
- scenario: Mount the sequence demo and invoke its returned stop function while the root remains mounted → the animation and listeners stop but the three bars and slider stay in the root. Starting again in that root appends a second set of controls and bars. The demo should remove the DOM it appended when it stops.
- evidence: read
- severity: medium
- size: line
- cause: missing DOM teardown
- confidence: sure

## Choosing a preview after rewinding leaves unused mixes attached to the transport
- where: site/src/live/examples/blend-modes.ts:353 (choose), site/src/live/examples/number-rules.ts:349 (choose)
- scenario: Select a new thumbnail, seek to a frame before the selection in the debug panel, release the hold, and select a different thumbnail before the old selection replays → rewind parks the abandoned preview's voices but leaves its mix attached. The new choice drops only the displayed mix and cuts the tape ahead, removing the recorded drop that would retire any intervening preview. Repeating this sequence accumulates attached mixes that the transport still visits on each sync. A new branch should retire previews it can no longer display.
- evidence: read
- severity: medium
- size: design
- cause: preview membership outlives discarded history branches
- confidence: sure

## Paused thumbnail changes accumulate preview history without a bound
- where: site/src/live/examples/preview-picks.ts:17 (follow)
- scenario: Pause either picker with its Play button and keep selecting thumbnails across animation frames → transport frames can advance while mix time stays fixed, so keep appends a fresh mix and handle for each selection. The horizon never moves past that time while paused. Each pick and the transport history it refers to stay retained, and follow can scan the growing list. Retention should be bounded even when the demo clock stands still.
- evidence: read
- severity: medium
- fix: site/src/live/examples/blend-modes.ts, site/src/live/examples/number-rules.ts
- size: design
- cause: retention bounded solely by mix time
- confidence: sure

## A restored large preview disappears from the debug panel
- where: site/src/live/examples/blend-modes.ts:344 (preview display), site/src/live/examples/number-rules.ts:340 (preview display)
- scenario: Open either picker with the debug panel, select another thumbnail, and seek the thumbnails' shared transport to before the change → the original large mix becomes active and renders again, but its replacement previously called close on it. Close unregisters it and destroys its GPU side, and the restoration code only recreates the drawing grid. The restored large mix should appear in the panel again as the active preview.
- evidence: read
- severity: low
- size: design
- cause: irreversible close during a reversible preview swap
- confidence: sure

## Selecting a thumbnail under a rewound debugger hold can make replay throw
- where: site/src/live/examples/blend-modes.ts:353 (choose), site/src/live/examples/number-rules.ts:349 (choose)
- scenario: Select B after A, use the debug panel to hold and rewind to A, select C on the page while the panel still holds the rewind, then play through the old selection → choose drops A immediately, but recording is muted while the hold is behind the tape's end. B's original recorded drop of A is still ahead and tries to drop A a second time, throwing that the mix is not on this transport. A thumbnail selection during the hold should leave a replayable transport.
- evidence: read
- severity: medium
- size: design
- cause: immediate membership mutation while history recording is muted
- confidence: sure

## The blend-mode labels omit crossings where layer order changes the color
- where: site/src/live/examples/blend-modes.ts:89 (ORDERED)
- scenario: Pause the disc near the right side of the ramp and compare the two band crossings for linearBurn, especially where the disc is opaque and the band is partly covered at its edge → applying the stronger burn first can clamp a channel to zero before the fractional band is applied. Reversing the same two layers can leave a different channel value. The preview omits the ordered label even though the page says unmarked crossings look alike.
- evidence: read
- severity: low
- size: line
- cause: order labels overlook partial coverage through a clipped blend
- confidence: sure

## Files read

site/src/live/examples/blend-modes.ts
site/src/live/examples/number-rules.ts
site/src/live/examples/preview-picks.ts
site/src/live/examples/sequence.ts

<!-- done: 6 findings, files read: 4 -->
