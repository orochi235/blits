## Seeking the debug feed leaves the visible roster at the current frame
- where: apps/stress/src/scenarios/feed/scenario.ts:294 (pullVisible)
- scenario: Open the browser with `?s=feed&panel`, let the feed fill and churn, then seek back to before the first arrivals. The tape rewinds the entrance voices, but the canvas still pulls the current `list` and `leaving` arrays. Items already dropped from those arrays cannot reappear on a seek to when they were visible, and the next workload step can branch the tape from the rewound time using the latest roster.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: roster and workload state live outside seek history
- confidence: sure

## The drop-verification queue grows with the run when the optional hook is skipped
- where: apps/stress/src/scenarios/feed/scenario.ts:191 (release)
- scenario: Drive the feed with repeated `step` calls and finish with `check`, as direct callers can do and the size-ten test does without a per-frame verification call. Every dropped item, including its handle and promise, stays in `dropped` until `check`, so a long run retains items in proportion to total churn. The delayed probe also misses residue that was present only at the drop frame.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: no bound or fallback drain for pending verification
- confidence: sure

## The canvas fits storage capacity instead of the occupied feed rows
- where: apps/stress/src/scenarios/feed/view.ts:20 (draw)
- scenario: Run the feed at size 100 on a 400 px tall canvas. The buffer reserves 4,401 entries including capacity for outgoing voices, but outgoing bars reuse rows in the same list coordinate space. With about 400 live rows, the settled list occupies about 36 px and each bar is about 0.045 px tall. Raising churn squeezes the same live list into a nearly invisible strip.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/feed/scenario.ts
- size: function
- cause: storage capacity used as layout height
- confidence: sure

## High churn sends newly arriving bars into their exit before they have appeared
- where: apps/stress/src/scenarios/feed/scenario.ts:200 (advance)
- scenario: At size 1000, a frame near the population target starts with about 400 live items and adds about 1,667 new ones. The roughly 1,667 departures then sample the combined pool, so most exits are items cued on that same frame. Their exit envelope runs while the 300 ms entrance opacity is still increasing from zero. Many red outgoing bars therefore brighten into view before disappearing, and most departure samples exercise an interrupted entrance instead of retiring an established row.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: newly arrived items enter the same-frame departure pool
- confidence: sure

## Files read

apps/stress/src/scenarios/feed/poisson.ts
apps/stress/src/scenarios/feed/scenario.ts
apps/stress/src/scenarios/feed/view.ts

<!-- done: 4 findings, files read: 3 -->
