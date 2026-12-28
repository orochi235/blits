## Skipping the optional per-frame verifier retains every departed item
- where: apps/stress/src/scenarios/feed/scenario.ts:191 (release)
- scenario: Drive the feed as the size-ten stress test does, stepping frames and yielding for completion promises without calling the optional `verify` hook. Every completed departure is kept in `dropped` until a verification call. A longer run using that loop retains an item and its entrance handle for every completed departure even though the live feed stays bounded.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: an unbounded verification queue depends on callers invoking an optional hook
- confidence: sure

## The drawing shrinks the live feed into a small strip at large supported sizes
- where: apps/stress/src/scenarios/feed/view.ts:20 (draw)
- scenario: Run the browser feed at size 100 or 1000. The live target stays at 400 rows, but the drawing divides the canvas height by more than 4,400 or 40,400 rows respectively. Those totals reserve storage for fading items, which keep their old row positions and overlap the live rows. At size 1000 on a 600 px canvas, 400 settled rows occupy only about 6 px. The feed should use a stable scale based on the row positions it draws so the live list remains visible as the workload grows.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/feed/scenario.ts
- size: function
- cause: storage capacity doubles as the drawing's vertical range
- confidence: sure

## Files read

apps/stress/src/scenarios/feed/poisson.ts
apps/stress/src/scenarios/feed/scenario.ts
apps/stress/src/scenarios/feed/view.ts

<!-- done: 2 findings, files read: 3 -->
