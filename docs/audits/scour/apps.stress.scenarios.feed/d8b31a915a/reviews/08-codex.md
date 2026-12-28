## Dropped items accumulate when a caller leaves verification until the end
- where: apps/stress/src/scenarios/feed/scenario.ts:192 (release)
- scenario: Use the step loop from the size-ten case in apps/stress/test/feed.test.ts, which steps and yields without calling the optional verify hook, for a longer run. Each departure that finishes adds its item and handle to dropped. Neither step nor read drains that array, so retained items grow with total departures even though the live population is bounded. Deferring verification should not require retaining every former item until check.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unbounded deferred verification queue
- confidence: sure

## A stalled replacement completion promise can pass the final check
- where: apps/stress/src/scenarios/feed/scenario.ts:182 (release)
- scenario: Reverse the replacement case in apps/stress/test/feed.test.ts so the original done promise fulfills at retirement and the getter exposes a different promise that stays pending once the voice is done. The original's callback clears awaiting, and Promise.all never increments doubled. Check reports success even though the handle now exposes a completion that never resolves.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: only the original promise has a timeout
- confidence: sure

## The early-completion check can miss a completion across synchronous steps
- where: apps/stress/src/scenarios/feed/scenario.ts:151 (hook)
- scenario: Combine the already-fulfilled done stub in the early-completion test with the controlled helper's synchronous through loop. After requesting one departure, step through the entire fade in one call before yielding. The callback sees the handle already done and accepts a promise that was fulfilled while the entrance was still frozen. The checker needs to observe per-frame completion before advancing the handle past the evidence.
- evidence: read
- severity: low
- fix:
- size: design
- cause: completion is judged from live state after a microtask delay
- confidence: sure

## Duplicate completions are reported at the end of the grace drain
- where: apps/stress/src/scenarios/feed/scenario.ts:286 (check)
- scenario: Extend the controlled replacement-promise test so both promises fulfill when the departure is dropped. The duplicate is observed around the drop, but the finding points to the final grace frame. Another call to check advances the reported frame again without another duplicate. The recorded frame should identify when the duplicate was observed.
- evidence: read
- severity: low
- fix:
- size: line
- cause: duplicate counter stores no observation frame
- confidence: sure

## Files read

apps/stress/src/scenarios/feed/poisson.ts
apps/stress/src/scenarios/feed/scenario.ts
apps/stress/src/scenarios/feed/view.ts

<!-- done: 4 findings, files read: 3 -->
