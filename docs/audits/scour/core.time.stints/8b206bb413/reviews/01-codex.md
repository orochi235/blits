## Instant spill overwrites a jump the fit already placed
- where: src/engine/time/fit.ts:368 (settle)
- scenario: Give a 100 ms span `fit: conclude()`, hold a nested span that cannot be skipped and lasts 200 ms, and cue a weak leaf with `earliest: 150`. Conclude schedules the leaf's last frame at 150 ms. The nested span still overflows, so instant spill rewrites the leaf's jump to `now` and shows its last frame at 0. Conclude's already scheduled jump should stay at 150 ms while spill handles the remaining work.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: spill rewrites existing skip placements
- confidence: sure

## Conclude reports non-skippable children as skipped to the next fit
- where: src/engine/time/fit.ts:278 (conclude)
- scenario: Use `pipe(conclude(), nextFit)` on a 100 ms span containing a 200 ms nested span. Layout correctly keeps the nested span playing and calls `nextFit` because the children still do not fit. The callback receives `plan.skip[0] === true` for the nested span. A callback that slows, speeds up, or grants more time based on the unskipped children omits the nested span even though it is the child consuming the budget. The skip bit should be false for that child.
- evidence: read
- severity: low
- fix:
- size: line
- cause: conclude sets skip without checking canSkip
- confidence: sure

## Files read

src/engine/time/fit.ts
src/engine/time/limits.ts
src/engine/time/origin.ts
src/engine/time/span-clock.ts
src/engine/time/stints.ts

<!-- done: 2 findings, files read: 5 -->
