## The blend button offers an activation that the edit silently refuses
- where: apps/playground/src/blits/blend.ts:141 (blendActivationFault)
- scenario: Put A and B in the same unblended role, set A to start with B, and leave B unanchored. Both can play independently. The blend button remains enabled because the preview only checks for lost targets. Clicking it copies A's anchor to B in the candidate, then the commit rejects B's new self-wait and leaves the role unchanged. The button should show why this blend cannot be enabled.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: activation preview omits the commit's self-wait check
- confidence: sure

## A reverse-rate edit can remove an entire blend from a span
- where: apps/playground/src/blits/blend.ts:119 (blendSpanFault)
- scenario: Cue two finite keys voices as a blend under a span with order set to together. Change one member's rate from 1 to -1 using the Voice panel's rate field. The edit copies -1 to every member and accepts the result because blendSpanFault checks only the order and patch kinds. The engine then refuses the backward span children, so the whole blend disappears. The edit should preserve the playable blend when the requested rate cannot be applied.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: shared span validation ignores the child rate
- confidence: sure

## A wave constructor error aborts cueing the entire composition
- where: apps/playground/src/blits/cueGroups.ts:184 (cueAll.ready)
- scenario: Set a wave's phase to 1.05 with the wave phase editor, or open a saved composition containing that value. The editor and loader accept it, and blits correctly refuses it. The spec builder invokes the constructor without catching that refusal, and cueAll calls the spec builder outside its catch. This aborts compilation of the entire composition instead of reporting the invalid wave and keeping unrelated voices playable.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/spec.ts, apps/playground/src/app/WaveFields.tsx
- size: function
- cause: spec construction escapes the per-item error boundary
- confidence: sure

## A blend cue refusal leaves its other omitted members without field errors
- where: apps/playground/src/blits/cueGroups.ts:262 (cueAll.cueMembers)
- scenario: Cue a blend of two keys voices and set its shared rate below zero while it is under a together span. The engine rejects the first member during preflight and cues neither. The catch reports the indexed member alone, so the other voice has no field error even though it vanished with its blend. Earlier blend-validation failures report the blocked peers as well as the immediate cause.
- evidence: read
- severity: low
- fix:
- size: function
- cause: indexed engine failures skip reporting the rest of the rejected blend
- confidence: sure

## A fixed later voice blocks wiring to an unambiguous earliest announcement
- where: apps/playground/src/blits/wire.ts:93 (queryForMark)
- scenario: Author three unscored announcements named beat in the order 300, 100, 500 ms, plus an ungrouped voice named beat with a fixed start of 900 ms. Drag the 100 ms announcement to the start of another ungrouped voice. The wire is rejected because a cued voice also matches by name, even though resolver earliest selects 100 ms across all four candidates. Without the later voice, the same drag succeeds.
- evidence: read
- severity: low
- fix:
- size: function
- cause: time-based selection treats every matching item as a competing time
- confidence: sure

## Files read
apps/playground/src/blits/blend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/same.ts
apps/playground/src/blits/wire.ts
<!-- done: 5 findings, files read: 5 -->
