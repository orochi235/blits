## Silencing an ordinary voice in a solo can prevent a follower from starting

- where: apps/playground/src/blits/cueGroups.ts:290 (cueAll)
- scenario: Give a looping function voice weight 1 and make it emit glow 0 when its callback sees full weight and glow 1 when it sees zero weight. Anchor a second voice after the first voice's end and fade the first at rest without a deadline. The patch can reach rest in the full mix while its copy in the follower's solo keeps producing a non-rest value. The sibling's patch needs its original weight to match the full mix's completion timing.
- evidence: read
- severity: medium
- fix: src/types/voice.ts, src/engine/fold/fold.ts, src/engine/fold/roles/roles.ts, src/engine/lanes/qualify.ts
- size: design
- cause: zero cue weight changes the patch's callback input as well as its output contribution
- confidence: sure

## A later blend member can silently lose a timing option its spec accepts

- where: apps/playground/src/blits/cueBlend.ts:30 (cueBlend)
- scenario: Call the typed helper with a pair of named keys patches with start times of 0 and 100. It cues both with the first start time and gives no error about the shared field disagreement. The helper should reject inconsistent shared settings or represent the shared settings once in its arguments.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/cueGroups.ts, apps/playground/test/blend.test.ts
- size: design
- cause: the member argument accepts a full voice spec but only the first member supplies shared fields
- confidence: sure

## A blend selector built with custom around easing keeps stale shares after a level edit

- where: apps/playground/src/blits/expr.ts:131 (compileIn)
- scenario: Set a two-member blend's selector to `around(4, { ease: u => u * level("gain")() })`. Sample a subject at the circle center with gain 0.25, then move the gain slider to 0.75 while paused. The blend can reuse the old 0.25 selector value because the guarded circle returns before `readsBy` attaches the level. The blend's cache checks the selector's registered input reporters and the circle geometry, which has not changed.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/pointer.ts
- size: function
- cause: the guarded spatial signal bypasses dependency registration
- confidence: sure

## A rejected promise from expression setup escapes the compile error handler

- where: apps/playground/src/blits/expr.ts:122 (compileIn)
- scenario: Enter `(async () => { throw Error("setup failed"); })()` as a weight expression. Setup produces a rejected promise, the compiler reports "must be a function", and the browser also dispatches an unhandled rejection. A promise returned later by a compiled callback has its rejection consumed, and setup should consume the rejection too.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the setup path checks the result's type without handling a promise rejection
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/cueBlend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/spans.ts

<!-- done: 4 findings, files read: 6 -->
