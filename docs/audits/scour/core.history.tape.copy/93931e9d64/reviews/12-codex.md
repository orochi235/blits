## A read ahead skips the first grid sample that can start an off-grid cue
- where: src/engine/history/tape/ahead.ts:152 (nextEvent)
- scenario: Sync a mix with a 10 ms grid at 0, cue a long constant patch for mix time 15 with a weight of `slew(level(1), { riseMs: 100, from: 0 })`, then project to 30. The projection stops at 15, which samples 10, so the pending cue cannot start at that stop. Its start mark is now behind the projection's clock and is skipped. The slew first samples at 30 and still has its initial weight, whereas syncing and probing at 20 and 30 gives it 10 ms to rise. The stop needs to land where the grid first samples the start.
- evidence: read
- severity: medium
- fix: src/engine/time/grid.ts
- size: function
- cause: event times compared and visited before rounding to an eligible sample
- confidence: sure

## A read ahead misses a start placed before a newly announced mark
- where: src/engine/history/tape/ahead.ts:44 (playAhead)
- scenario: Sync at 0, cue a long constant patch with `anchor: { start: { after: 'go', by: -20 } }` and a weight of `slew(level(1), { riseMs: 100, from: 0 })`, then announce `go` at host time 100. Project to 90 before another sync. The cue was waiting when it was made, and the projection repins starts without settling anchors before looking for events. It sees the announcement at 100 but misses the resulting start at 80, so the slew first samples at 90 with weight 0. Syncing and probing at 80 and 90 gives a positive weight at 90.
- evidence: read
- severity: medium
- size: function
- cause: event selection precedes anchor placement
- confidence: sure

## An intermediate mark can prevent a voice from fading out at rest on the projected frame
- where: src/engine/history/tape/ahead.ts:80 (playAhead)
- scenario: Use a mean channel with an explicit rest of 0. Cue a constant voice at 10 and a second voice at 10 that starts returning 0 at elapsed 200, with a constant function weight of 1. Sync and probe at 0, fade the second voice at rest, then announce a mark at 100. Project and probe at 200. The intermediate stop creates the final copy with `stop = true` because the mark was unrecorded. The final probe leaves the second voice contributing weight at 0, yielding 5. Syncing and probing at 100 and 200 yields 10 because the second voice reaches rest at 200 and no longer contributes there.
- evidence: read
- severity: medium
- size: function
- cause: intermediate stop flag persists on subsequent sampled frames
- confidence: sure

## Files read
src/engine/history/tape/ahead.ts
src/engine/history/tape/copy.ts
src/engine/history/tape/inspect-page.ts
src/engine/history/tape/placed.ts

<!-- done: 3 findings, files read: 4 -->
