## A default nested span advertises weak priority to its parent’s fit
- where: src/engine/time/span-plan.ts:186 (planFit)
- scenario: Give a parent span a custom fit that speeds up weak children first, and cue a nested span with `faster: 2` and no priority overrides. The callback sees the nested span as weak and can accelerate it ahead of stronger siblings. A span defaults to strong and its documented parent priority defaults to its own priority, so the callback should see strong.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: line
- cause: parent claim falls back to the leaf default instead of the nested span’s effective priority
- confidence: sure

## A custom fit can pass its budget check by speeding up a pinned child
- where: src/engine/time/fit.ts:339 (settle)
- scenario: In a 500 ms together span, use a custom fit that doubles rates when the plain plan runs long. Start a required 400 ms child, sync to 100 ms, manually set its rate to 0.5, and cue another child. The fit prices the first child at 300 ms and accepts the plan against the remaining 400 ms. Playback preserves the manual rate, so it actually has 600 ms left, but the report has `fell: false`. The budget check should use the same pinned rate that playback does.
- evidence: read
- severity: medium
- fix: src/engine/time/span-plan.ts, src/engine/time/spans.ts
- size: function
- cause: manual rate normalization happens after fit acceptance
- confidence: sure

## A queued child turned backward while waiting uses zero time in the fit
- where: src/engine/time/span-plan.ts:67 (leftOf)
- scenario: In an unbudgeted queue, cue a 200 ms patch followed by a 100 ms patch. Before the second starts, set its handle rate to -1, then cue a third patch. The documented pending reversal starts the second patch at elapsed 100, but the fit subtracts that from its forward end and gives the third patch the same 200 ms start. The third should wait until 300 ms, when the second reaches elapsed 0.
- evidence: read
- severity: medium
- size: function
- cause: pending reverse playback is measured against its forward endpoint before checking clock crossings
- confidence: sure

## A reversing ramp at elapsed zero makes its child disappear from the fit
- where: src/engine/time/span-plan.ts:115 (lineUp)
- scenario: Start a 200 ms patch in a queue and sync past its first frame. Seek its handle to elapsed 0, ramp its rate from 1 to -1 over 200 ms, and cue another patch before the next sync. The ramp spends 200 ms above elapsed 0 before returning there, but the fit excludes the first patch because the ramp’s target is negative and its current elapsed equals the lower endpoint. The second patch starts immediately instead of waiting for the ramp’s exit.
- evidence: read
- severity: medium
- size: function
- cause: directional distance filters children before evaluating the ramp’s next crossing
- confidence: likely

## Files read

src/engine/time/fit.ts
src/engine/time/span-plan.ts
src/engine/time/spans.ts

<!-- done: 4 findings, files read: 3 -->
