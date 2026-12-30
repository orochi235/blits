## A subgroup loses its own fade when an ancestor cuts it short
- where: apps/playground/src/blits/scoreHeaders.ts:56 (headerOf)
- scenario: Set an outer owner's end to 500 ms with no fade. Give its subgroup an out at 200 ms and a 400 ms fade out, and give that subgroup a looping child. The subgroup fades from 200 to 500 ms before the outer owner takes it away. Its header discards the fade when it replaces the subgroup's uncut 600 ms end with 500 ms, so the score depicts a full-height bar until the hard cut.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: function
- cause: ancestor truncation replaces the subgroup envelope
- confidence: sure

## A subgroup that can never start still gets a visible bar
- where: apps/playground/src/blits/scoreHeaders.ts:71 (headerOf)
- scenario: End an outer owner at 300 ms and set a subgroup to start at 500 ms under it. Put a looping voice in the subgroup. The timing query can give the subgroup a nominal play start but no visible interval. The header combines a 500 ms entry with a 300 ms end and remains drawable, so headerExtent renders a minimum-width bar at 500 ms, after the outer owner has already ended.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/widgets/ScoreLanes/geometry.ts, apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx
- size: function
- cause: nominal placement is treated as a visible interval
- confidence: sure

## Body drags treat the winning branch of an any end anchor as fixed
- where: apps/playground/src/blits/score.ts:102 (endMoves)
- scenario: Give A a long loop and end it on any of B's end or C's end. B starts with A and ends after 400 ms, while independent C ends at 1500 ms. A's cut is at 400 ms and follows A on small moves because B still wins. The self-wait check returns false because C can resolve independently, so the drag clamps A's start to 399 ms. A move to 500 ms should be possible and would place the cut at 900 ms.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: cycle detection is used as a test for which resolved branch controls the cut
- confidence: sure

## Files read

apps/playground/src/blits/keyed.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/scoreHeaders.ts

<!-- done: 3 findings, files read: 4 -->
