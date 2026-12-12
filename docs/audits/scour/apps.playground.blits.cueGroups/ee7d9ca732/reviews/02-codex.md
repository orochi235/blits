## A nested span's parent-fit priority overwrites its own fit priority
- where: apps/playground/src/blits/cueGroups.ts:193 (cueAll/ready)
- scenario: Nest a span configured as Required in Span Fields under another span and set the nested span's child priority to Weak in Hints. The child hint overwrites the span priority on the spec before `m.span` constructs its fit claim. The inner span then treats its own budget as Weak and can run long where its Required fit should spill weaker children.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/composition.ts, src/types/voice.ts, src/engine/time/spans.ts, src/engine/time/span-plan.ts
- size: design
- cause: one spec field represents two independent priorities
- confidence: sure

## A fade at rest ends a silent blend sibling early and moves dependent solo cues
- where: apps/playground/src/blits/cueBlend.ts:46 (silent)
- scenario: Blend two looping voices, select the first at its stop, and anchor a third voice to the first voice's end. Give the first a constant non-rest function patch that writes scale 2. Use the live panel to fade the first voice at rest with a finite deadline. In the full mix its output never rests, so its end is the deadline. In the third voice's solo, the first voice's replacement returns an empty delta, which blits regards as rest on its next read. That copy retires before the deadline, so the third voice starts early in the solo.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts, src/engine/fold/contribution.ts
- size: design
- cause: silencing patch output also changes the rest test that controls cue lifetime
- confidence: sure

## Files read

apps/playground/src/blits/cueBlend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts

<!-- done: 2 findings, files read: 3 -->
