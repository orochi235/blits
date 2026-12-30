## A pinch can scrub the timeline when the second finger lands outside it
- where: site/src/explainers/kit/Timeline.tsx:148 (Timeline)
- scenario: On a touch screen, start a pinch with one finger on the timeline graph and put the second finger on the neighboring stage. The second pointer's down event never reaches the slider. If the first finger moves sideways past the scrub threshold before the browser cancels its pointer stream, the slider seeks during the pinch. The native touchmove listener checks for two fingers only when deciding whether to prevent scrolling, so it cannot stop that seek.
- evidence: read
- severity: medium
- size: function
- cause: multi-touch detection depends on both pointers starting inside the slider
- confidence: likely

## The Mix timeline keeps plotting the previous ledger subject after a column is picked
- where: site/src/explainers/kit/courses.ts:58 (coursesOver)
- scenario: Open the Mix explainer with its default focus at index 2, then click the column at index 3. The ledger switches to index 3, which Pulse does not reach. The timeline still labels and draws Pulse's height curve using index 2. coursesOver takes its solo pose from the preview player's initial ledger subject, and the live view-only selection never reaches that sampler. The global weight band should still include Pulse's weight for the even subjects, while its subject-specific curve should reflect the newly selected ledger subject.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx
- size: function
- cause: preview sampling uses the run's initial ledger focus
- confidence: sure

## Files read

site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/courses.ts
site/src/explainers/kit/inert.ts

<!-- done: 2 findings, files read: 3 -->
