## A departing bar's row depends on whether the feed was read before departure
- where: apps/stress/src/scenarios/feed/scenario.ts:142 (depart)
- scenario: Use the controlled feed test's sequence that steps through frame 30 without reading and then departs a settled nonzero row. On its first read during the fade, the row is still in pullVisible but the spring's first target check sees gone and refuses it. Its settled entrance adds zero y, so it fades at y=0. Reading the same row before departure makes the spring cache acceptance and retain its row during the fade. Both sequences should fade at the departing position.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mutable departure state controls a first-sight target and clears the row while it is still drawn
- confidence: sure

## Seeking the debug feed restores voices without restoring the displayed feed
- where: apps/stress/src/scenarios/feed/scenario.ts:64 (feed)
- scenario: Open the stress feed with the debug panel, let a visible row depart and finish fading, then seek back to before the departure → the tape can restore that row's entrance voice, but the item has already been removed from both list and leaving, the only inputs to pullVisible. The canvas omits the restored item instead of drawing the earlier feed membership.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the tape records mix changes while feed membership is held in mutable host arrays
- confidence: sure

## The dropped-subject check skips most departures at higher workload
- where: apps/stress/src/scenarios/feed/scenario.ts:183 (release)
- scenario: Run the size-ten workload, which the feed test shows has more than 100 pending departures at frame 239. As those drain, release evicts earlier dropped items once it has 64. A stale pose on any evicted item can pass check because it only probes the final 64 items. Each dropped item should be covered by the advertised stranger-pose check.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the checker retains a bounded suffix without verifying evictions
- confidence: sure

## Files read
apps/stress/src/scenarios/feed/poisson.ts
apps/stress/src/scenarios/feed/scenario.ts
apps/stress/src/scenarios/feed/view.ts

<!-- done: 3 findings, files read: 3 -->
