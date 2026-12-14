## A nested span's parent-facing priority overwrites its own fit priority
- where: apps/playground/src/blits/cueGroups.ts:199 (cueAll / ready)
- scenario: Under a parent span, set a child span's own priority to required and its priority as a child to weak. The child span should remain strict about fitting its own children while yielding to its parent. The child hint overwrites the span's own priority before cueing, so its internal fit treats the budget as weak and can let children run long where a required span would skip them.
- evidence: read
- severity: medium
- fix: src/types/voice.ts, src/engine/time/spans.ts, src/engine/time/span-plan.ts
- size: design
- cause: two independent priorities share one spec field
- confidence: sure

## A backward motion blend member has an end mark in the full mix but none in sibling solos
- where: apps/playground/src/blits/cueBlend.ts:46 (silent)
- scenario: Blend a spring and a keys voice at rate -1 with a shared initial seek of 100 ms. Add a follower anchored after the spring's end. In the full mix and the spring's own solo, the spring reaches its start and ends 100 ms later. In the follower's solo, the spring's replacement is a zero-duration function patch, so the engine treats it as an endless backward voice with no ending edge and the follower waits indefinitely.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: design
- cause: the silent replacement loses motion-specific clock behavior
- confidence: sure

## A blend member faded at rest can end early in every other solo
- where: apps/playground/src/blits/cueBlend.ts:46 (silent)
- scenario: Blend two time-independent function patches at selector 0.5, with the first continuously writing scale 2. In its Live panel, fade the first member at rest with a 1000 ms deadline. The full mix keeps it alive until the deadline because scale 2 never rests. The sibling solos read an empty delta for it and immediately count those subjects as rested, retiring the member early. A follower anchored after that member's end can then start early in its solo.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/voice/fade.ts
- size: design
- cause: the empty replacement is also used to decide when the voice rests
- confidence: sure

## Files read

apps/playground/src/blits/cueBlend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts

<!-- done: 3 findings, files read: 3 -->
