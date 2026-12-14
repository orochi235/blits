## High feed sizes drain the live list every frame
- where: apps/stress/src/scenarios/feed/scenario.ts:195 (advance)
- scenario: Run the supported size 1000. An ordinary frame brings about 1,667 arrivals, then the departure controller treats that incoming batch as excess over the 400-item target. Starting near empty gives a departure mean of about 1,730, which commonly drains the entire batch and leaves almost no live rows for the next frame. The workload should retain a live population around its target while increasing churn.
- evidence: read
- severity: medium
- size: function
- cause: feedback measures population after arrivals and before departures
- confidence: sure

## Small default runs can pass without exercising any departures
- where: apps/stress/src/scenarios/feed/scenario.ts:193 (advance)
- scenario: Run `npm run stress -- feed --size 0.05` with the default 3,600 frames. The workload generates about 300 arrivals in that minute, with departure sampling disabled until the list reaches 400. The run ordinarily finishes and passes its checks without exercising exit fades, completion promises, or dropping any item, despite the documented positive departure rate at that size.
- evidence: read
- severity: medium
- size: function
- cause: fixed warmup population can exceed the whole run's expected arrivals
- confidence: sure

## Rewinding the debug feed cannot restore rows that have since left
- where: apps/stress/src/scenarios/feed/scenario.ts:274 (pullVisible)
- scenario: Open the feed with `?panel`, let a visible item finish leaving, and seek back to a frame before its departure within the ten-second tape window. The tape can restore its entrance and spring, but the canvas only requests subjects from the current list and current leaving set. The item is absent from both and stays missing at a time it should be visible. Seeking across a filter change has the same mismatch for rows filtered out at the live head.
- evidence: read
- severity: medium
- size: design
- cause: replay restores mix state while drawing uses live list membership
- confidence: sure

## Pausing in the debug panel continues to churn the feed
- where: apps/stress/src/scenarios/feed/scenario.ts:188 (advance)
- scenario: Pause a populated feed from the panel and leave it paused for several seconds. The transport holds its clock, but the browser keeps calling `step` and the scenario still removes rows, appends arrivals, and reshuffles its live list. The canvas can lose or reclassify rows at a fixed mix time.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts
- size: design
- cause: workload mutations continue outside the held transport
- confidence: sure

## The completion check accepts a promise that resolves before its voice leaves
- where: apps/stress/src/scenarios/feed/scenario.ts:147 (hook)
- scenario: Use the existing controlled departure test setup with an entrance handle whose original `done` is already fulfilled while the voice still has its normal 200 ms exit fade. The hook counts it as resolved on the next microtask, then release skips tracking it and check passes when the voice eventually leaves. The handle contract requires completion on removal, so the audit should flag this ordering just as it flags a stalled promise.
- evidence: read
- severity: low
- size: function
- cause: resolution is counted without checking whether the voice has left
- confidence: sure

## An exit first read after departure loses its row position
- where: apps/stress/src/scenarios/feed/scenario.ts:143 (depart)
- scenario: Run a large feed whose first arrival batch exceeds 400, such as size 300, and choose an item from a middle row for departure in that same step. No read has met that item on the spring yet. The departure marks it visible for the outgoing pull but sets `gone` before the pull, so the spring's first target test rejects it. The exit then has only its entrance's small negative y offset and appears at the top edge instead of fading at its row. An item read in an earlier frame keeps the spring's cached reach and position.
- evidence: read
- severity: medium
- size: function
- cause: visible exit eligibility uses list membership while spring reach uses the later gone flag
- confidence: sure

## Files read

apps/stress/src/scenarios/feed/poisson.ts
apps/stress/src/scenarios/feed/scenario.ts
apps/stress/src/scenarios/feed/view.ts
<!-- done: 6 findings, files read: 3 -->
