## A shallow ramp from rest makes reachable start times infinite
- where: src/engine/time/clock.ts:290 (timeWith)
- scenario: A paused owner ramps from rate 0 to 0.000001 over 1,000,000 ms, with a child scheduled 0.125 local ms ahead. The clock reaches that start halfway through the ramp, but the shallow-acceleration branch divides by the initial rate of zero and returns Infinity. The inverse should return the anchor plus 500,000 ms.
- evidence: read
- severity: medium
- fix: src/engine/time/clock.ts
- size: function
- cause: absolute acceleration cutoff drops the quadratic term
- confidence: sure

## A rate change after a keep-state seek loses the frozen end time
- where: src/engine/time/origin.ts:30 (leave)
- scenario: Cue a stateful 100 ms patch with freeze after and no stagger. Seek from elapsed 50 to 200 at mix time 50 with state set to keep. At mix time 60 change its rate from 1 to 2. The rate change drops the clock linking the current anchor at 60 to the seek at 50 because the older clock already reached zero. keptEnd then rejects the gap, and endFor uses the new clock's extrapolated finish at mix time 5 instead of the seek at mix time 50.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts
- size: function
- cause: clock retention checks origins but drops links needed by keptEnd
- confidence: sure

## A long-lived owner retains an unbounded history of child coast times
- where: src/engine/time/owner.ts:45 (Holding.left)
- scenario: Keep a group alive with a looping child and repeatedly cue short finite children that finish and retire at increasing mix times. Each retired child adds a coast pair that remains for the life of the owner, even with history disabled. Without history only the latest coast is needed. With bounded history, pairs older than the seek window can be compacted to one baseline.
- evidence: read
- severity: medium
- fix: src/engine/time/owner.ts, src/engine/voice/fade.ts
- size: design
- cause: coast entries are only removed by seeking backward
- confidence: sure

## Reverse loop boundaries can sample the end of the pass
- where: src/engine/time/clock.ts:336 (phaseBefore)
- scenario: Read a beginless loop with a 0.3 ms pass at elapsed -3 ms, exactly ten passes before zero by the same product check used for positive times. The remainder is a tiny negative number, which gets wrapped to a phase just below 1. A remapped loop with distinct endpoints samples near the end instead of at the start.
- evidence: read
- severity: low
- fix: src/engine/time/clock.ts
- size: function
- cause: negative phases use remainder without checking the pass boundary
- confidence: sure

## A reversal ramp hides the last backward crossing from a frozen record
- where: src/engine/time/origin.ts:57 (pastRunBack)
- scenario: Cue a stateful voice with freeze before at elapsed 20 and rate -1, ramp it to +1 over 100 ms, and advance directly to the turn at 50 ms. It crossed elapsed zero at about 27.64 ms and is now before its start. The turn saves the mixed-sign ramp and reanchors to run forward. pastRunBack skips the saved ramp entirely, so the frozen record cannot step to the actual crossing.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts
- size: function
- cause: historical lookup excludes every mixed-sign ramp, including its backward segment
- confidence: sure

## A ramp to a stop can reach its endpoint without the inverse recognizing it
- where: src/engine/time/clock.ts:284 (timeWith)
- scenario: Start at elapsed 0 and ramp from rate 0.1 to 0 over 11 ms. elapsedWith reads 0.55 at the end, but timeWith computes the endpoint as 0.5499999999999999. A 0.55 ms voice can visibly reach its end while its due time is Infinity, so the due queue never visits it to begin its end fade.
- evidence: read
- severity: medium
- fix: src/engine/time/clock.ts
- size: function
- cause: forward and inverse ramp integrals round the endpoint differently
- confidence: sure

## Nested clocks can turn an unreachable start into a finite mark
- where: src/engine/time/owner.ts:66 (mixTime)
- scenario: Nest a paused owner inside a reverse-running owner inside another paused owner. Cue a child at local time 100 on the innermost owner, which stands at zero. The innermost inverse yields Infinity, the reversed inverse turns it into negative Infinity, and the outer paused inverse maps that to its finite anchor. The child's start mark can then be reported at the outer anchor while its start remains unreachable.
- evidence: read
- severity: medium
- fix: src/engine/time/owner.ts
- size: line
- cause: recursive clock conversion treats the unreachable sentinel as an elapsed time
- confidence: sure

## Files read

src/engine/time/clock.ts
src/engine/time/origin.ts
src/engine/time/owner.ts

<!-- done: 7 findings, files read: 3 -->
