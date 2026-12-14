## Items that arrive and depart between draws fade in at the top of the feed
- where: apps/stress/src/scenarios/feed/scenario.ts:131 (depart)
- scenario: At high feed sizes, a departure can select an item added earlier in the same step, before any pull has seen it. The browser can also step several frames between draws. The item's nonnegative row is treated as proof it was visible, so the next pull includes it as a red exit. The spring's first target check sees `gone` and refuses it, leaving only the entrance's negative y offset, which approaches zero as entrance alpha rises during the exit fade. An item never shown should not appear as an exit at the top edge.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: list membership is used as a proxy for prior presentation
- confidence: sure

## A scaled-down default run can omit the entire departure workload
- where: apps/stress/src/scenarios/feed/scenario.ts:193 (advance)
- scenario: Run feed at the accepted size 0.05 for the default 3,600 frames. At the documented scaled rate of five arrivals and departures a second, the run expects roughly 300 arrivals over its minute. It almost always finishes below the hardcoded 400-item startup threshold, so it exercises zero departures, exit fades, drops, or completion checks and can pass without running them.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unscaled warm-up threshold gates all departures
- confidence: sure

## The departure controller targets the population before departures
- where: apps/stress/src/scenarios/feed/scenario.ts:195 (advance)
- scenario: At size 100, each frame adds about 167 arrivals before measuring the error from `TARGET`. With 400 items left from the previous frame, the expected departure count becomes about 175, so the controller drives the live population down. Away from the caps its equilibrium after a frame is about 233 items, not 400, and the shortfall grows with size. Base the correction on the population that remains between frames.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: feedback includes the incoming frame's arrivals
- confidence: sure

## Seeking in the debug panel leaves feed membership at the later frame
- where: apps/stress/src/scenarios/feed/scenario.ts:275 (pullVisible)
- scenario: Open the browser feed with `?panel`, let a visible item retire completely, then seek to a recorded time before it departed. The mix tape can restore that item's entrance, but the item is no longer in either `list` or `leaving`, so it cannot appear in the drawn feed. The renderer should use the membership at the time being inspected.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the mix rewinds without rewinding scenario membership
- confidence: sure

## Files read

apps/stress/src/scenarios/feed/poisson.ts
apps/stress/src/scenarios/feed/scenario.ts
apps/stress/src/scenarios/feed/view.ts

<!-- done: 4 findings, files read: 3 -->
