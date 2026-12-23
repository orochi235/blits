## The IK arm moves downward when the hold raises it
- where: apps/stress/src/scenarios/rig/view.ts:57 (draw)
- scenario: During a full IK hold, an arm bone's positive height offset of 0.5 to 1.5 increases its canvas y coordinate. Canvas y increases downward, so the held arm is drawn lower than its rest joint instead of raised.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/rig/view.ts
- size: line
- cause: world height added to downward canvas coordinate
- confidence: sure

## A single character is drawn off center on a wide canvas
- where: apps/stress/src/scenarios/rig/view.ts:42 (draw)
- scenario: Set rig size to 0.1 for one character on a 1600 by 400 canvas. The grid chooses two columns and puts the character at x=400, leaving the other half empty. A one-character grid should center the figure at x=800.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/rig/view.ts
- size: line
- cause: column count can exceed character count
- confidence: sure

## Browser drawing pulls the entire rig a second time
- where: apps/stress/src/scenarios/rig/scenario.ts:290 (draw)
- scenario: At the default size, a browser callback that plays one frame already pulls rotations and positions for 1,000 bones through read before it calls draw. Draw pulls both channels for all 1,000 bones again to render only the positions. The headless runner makes one pull for that frame, and the browser can render the positions already sampled by read.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/rig/scenario.ts
- size: line
- cause: draw resamples the current pose
- confidence: sure

## Files read

apps/stress/src/scenarios/rig/clips.ts
apps/stress/src/scenarios/rig/expect.ts
apps/stress/src/scenarios/rig/scenario.ts
apps/stress/src/scenarios/rig/view.ts

<!-- done: 3 findings, files read: 4 -->
