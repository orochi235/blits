## A nested span claims weak priority by default even when its own priority is strong
- where: src/engine/time/span-plan.ts:186 (planFit)
- scenario: Cue a span with duration 200 and default priority inside a span with duration 100 and priority strong, then add a 150 ms ordinary child to the outer span. A custom outer fit receives weak for the nested span and can give it less time on that basis. SpanSpec.parentPriority documents that the nested span should claim its own priority, which is strong here.
- evidence: read
- severity: medium
- size: line
- cause: fallback uses the child's raw spec and the ordinary-voice default
- confidence: sure

## A reversing ramp starting at the lower bound is priced as already finished
- where: src/engine/time/span-plan.ts:87 (remaining)
- scenario: Cue a 100 ms child with earliest: 50 in a synced queue span. Sync at its scheduled start, then call child.ramp(-1, 100) and cue its successor. The first child starts at elapsed 0, moves forward to elapsed 25, and returns to 0 at span time 150. remaining returns zero before checking crossings because goingBack sees the negative target and leftOf sees elapsed equal to soonest. The successor should queue behind the 100 ms trip. The same shortcut prices a pending child manually set to rate -1 at zero duration: it starts from its forward end by default, so the forward distance is zero even though a full backward pass remains.
- evidence: read
- severity: medium
- size: function
- cause: distance to the eventual exit substituted for time to reach it
- confidence: likely

## Settlement accepts a custom plan that only fits at a rate the engine discards
- where: src/engine/time/fit.ts:340 (settle)
- scenario: Give a 200 ms strong span a custom fit that doubles the first child's rate only when two children are present. Cue a 200 ms child, sync at 50, pin its rate to 1, then cue a required 75 ms successor. Settlement prices the first child's remaining 150 ms at 75 ms, so it accepts the 150 ms plan and reports fell false. Application restores the pinned rate, queues the successor at 200, and runs until 275. Settlement should evaluate the effective plan, including the pinned rate, so its budget and spill decision agrees with what plays.
- evidence: read
- severity: medium
- fix: src/engine/time/span-plan.ts, src/engine/time/spans.ts
- size: design
- cause: manually pinned rates are normalized only after fit acceptance
- confidence: sure

## Files read

src/engine/time/fit.ts
src/engine/time/span-plan.ts
src/engine/time/spans.ts
<!-- done: 3 findings, files read: 3 -->
