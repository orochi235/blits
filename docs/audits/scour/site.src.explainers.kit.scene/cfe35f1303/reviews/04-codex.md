## Scrubbing backward on a boomerang's return leg can restart at zero
- where: site/src/explainers/kit/playhead.ts:65 (Playhead.seek)
- scenario: Let an explainer turn around, then use its scrubber to choose an earlier point in the score. The scrub seeks into tape recorded at a positive rate, restoring that rate while the playhead still records the reverse leg. On the next sync the reverse branch sees the positive rate and jumps to zero instead of continuing from the scrubbed position.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/playhead.ts
- size: function
- cause: scrub restores tape rate without reconciling playback direction
- confidence: sure

## A delayed animation frame discards all elapsed playback time
- where: site/src/explainers/kit/playhead.ts:85 (Playhead.sync)
- scenario: A focused explainer stays playing but browser work blocks animation frames for 1.2 seconds while the score is partway through. The next callback halts and rebases the player, so it redraws at the old score time. The mix should sync through the elapsed time while playback is active.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/playhead.ts
- size: line
- cause: timestamp gap treated as an explicit pause
- confidence: sure

## A boomerang loses the elapsed time beyond its return to the start
- where: site/src/explainers/kit/playhead.ts:94 (Playhead.sync)
- scenario: On the reverse leg at score time 40 ms and rate −1, a 100 ms frame interval crosses the start and leaves 60 ms for the forward leg. The playhead seeks to zero and anchors there at the current timestamp, so the forward leg loses those 60 ms even though the forward-to-backward turn accounts for overshoot.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: return turn receives only the clamped replay position
- confidence: sure

## A non-grid endpoint wraps on the first frame after resuming
- where: site/src/explainers/kit/playhead.ts:110 (Playhead.sync)
- scenario: In the Score explainer, choose a tempo that puts the score end between two frame samples, press End on the timeline, and resume in Loop mode. The scrub anchors the mix at the first grid point beyond the duration. The first resumed sync advances no time, but the raw mix time exceeds the duration and triggers a wrap. An aligned endpoint waits until time passes.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/playhead.ts
- size: function
- cause: repeat boundary compares the rounded mix position with the unrounded score endpoint
- confidence: sure

## Holding one side of the Time comparison lets the other side drift
- where: site/src/explainers/kit/players.ts:44 (usePlayers)
- scenario: While the Time comparison plays, hold its main mix in the debug panel. The main playhead stops and the rebased twin keeps advancing because the factory gives it an independently repeating playhead and the live loop syncs both. The comparison displays outcomes from different points in the simulated run even though the twin is supposed to follow the main player's time.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx
- size: design
- cause: twin shares animation timestamps but has no playback-position coordination
- confidence: sure

## Blurring the Role explainer breaks the role's handover for the focused subject
- where: site/src/explainers/kit/settle.ts:170 (settled)
- scenario: Leave the Role explainer at its default multiply channel and same-role setting, and blur during the middle of the handover. With both voices writing 0.06 at half weight, the role contributes one factor of 0.06. At half fade that factor should move to 0.53. Instead the settled view scales the two solo factors to 0.765 each and multiplies them, showing about 0.5852. The stage jumps as soon as settling starts because the two solos omit the role's joint fold.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/settle.ts, site/src/explainers/kit/player.ts, site/src/explainers/kit/scene.ts
- size: design
- cause: independently folded solos are treated as the main mix's fold contributions
- confidence: sure

## Files read

site/src/explainers/kit/ledger-rows.ts
site/src/explainers/kit/players.ts
site/src/explainers/kit/playhead.ts
site/src/explainers/kit/scene.ts
site/src/explainers/kit/settle-ms.ts
site/src/explainers/kit/settle.ts

<!-- done: 6 findings, files read: 6 -->
