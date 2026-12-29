## A two-finger touch can seek when the second finger lands outside the timeline
- where: site/src/explainers/kit/Timeline.tsx:126 (Timeline)
- scenario: Put one finger on the timeline and another just below it, then lift the first finger without moving it. The second pointerdown never bubbles through the slider, so the slider still treats the primary pointerup as a single-finger tap and seeks. A two-finger gesture should leave the playhead alone, as it does when both fingers land inside the slider.
- evidence: read
- severity: medium
- size: function
- cause: multi-touch cancellation only sees pointerdowns inside the slider
- confidence: sure

## Course channel lines keep showing the old ledger subject after a subject pick
- where: site/src/explainers/kit/courses.ts:40 (coursesOver)
- scenario: In the Mix explainer, switch the ledger focus from an even lamp to an odd lamp. Pulse targets only even lamps, so its solo height should disappear from the focused subject's course while its all-subject weight band stays. The ledger switches subjects immediately, but the course still draws the old subject's height because the preview player always samples the ledger subject from the original run config.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx
- size: design
- cause: course sampling uses the run's initial ledger subject instead of the selected subject
- confidence: sure

## Files read

site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/courses.ts
site/src/explainers/kit/inert.ts

<!-- done: 2 findings, files read: 3 -->
