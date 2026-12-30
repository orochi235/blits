## A second finger outside the timeline leaves the scrub active
- where: site/src/explainers/kit/Timeline.tsx:126 (Timeline)
- scenario: Start scrubbing with one finger, put a second finger on the adjacent canvas, and lift it without moving far enough to start a browser gesture. The second pointerdown never reaches the slider. The original drag remains active and its next move or release seeks again. The same two-finger sequence cancels the scrub when the second finger lands inside the slider.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: second-touch detection limited to the slider's event subtree
- confidence: sure

## Timeline channel curves keep the previous ledger subject
- where: site/src/explainers/kit/courses.ts:58 (coursesOver)
- scenario: In the Mix explainer, leave Pulse on and change Ledger subject from the default 2 to 3. Pulse targets only even subjects. The ledger switches to subject 3, but Pulse's height curve still shows the contribution for subject 2. The channel curve is documented as the solo value for the ledger subject and should have no Pulse curve for subject 3. The weight band can still show Pulse's maximum weight across all subjects.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx
- size: design
- cause: preview solo samples use the run's initial subject instead of the current ledger selection
- confidence: sure

## Files read
site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/courses.ts
site/src/explainers/kit/inert.ts

<!-- done: 2 findings, files read: 3 -->
