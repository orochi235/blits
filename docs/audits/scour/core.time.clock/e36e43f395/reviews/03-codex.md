## Inverting a gentle ramp can return infinity for an elapsed time it reaches
- where: src/engine/time/clock.ts:290 (timeWith)
- scenario: Ramp from 0 to 0.000001 over 1000000 ms and ask when elapsed reaches 0.125 from a zero anchor. The quadratic coefficient is 5e-13, so the linear shortcut divides by the zero starting rate and returns infinity. The clock reaches 0.125 after 500000 ms.
- evidence: read
- severity: low
- fix:
- size: function
- cause: absolute cutoff on the quadratic coefficient
- confidence: sure

## A backdated fade can resume the fade-in with too much progress
- where: src/engine/time/clock.ts:102 (stalled)
- scenario: Start a 1000 ms fade-in at 0. Fade out at 100 and rise at 200, then at 250 call fade({ at: 50, over: 1000 }) and rise at 300. The second interruption replaces [100, 200] with [100, 300], so the fade-in resumes with 100 ms of progress. The union of the two interruptions is [50, 300], leaving 50 ms of progress.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: merging only the last interval and taking its start unconditionally
- confidence: sure

## Exact reverse pass boundaries can sample the previous pass's end
- where: src/engine/time/clock.ts:336 (phaseBefore)
- scenario: Read sourceAt for a linear remap with length 0.1 at elapsed -(3 * 0.1). The remainder is a tiny negative value and the phase is nearly 1. At the computed start of the pass, the phase should be 0, matching the boundary convention at positive elapsed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: remainder does not agree with rounded pass boundaries
- confidence: sure

## Resuming an owner can advance the fade of a child cued while it was paused
- where: src/engine/time/origin.ts:172 (startedAt)
- scenario: Run an owner from mix time 0 to 100, pause it, cue a child at mix time 200 with the default local start of 100 and a 400 ms fade-in, then resume the owner at mix time 300 and probe a new subject. While paused, the child's start is correctly clamped to its cue at 200. After resuming, ownerReading extrapolates the current clock back to the cue and gives 0 instead of the historical reading of 100. startedAt falls back to 100, advancing the new subject's fade by 100 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: extrapolating the current owner clock to a historical cue
- confidence: sure

## A seek can leave a stale backward crossing visible to a frozen subject
- where: src/engine/time/origin.ts:31 (leave)
- scenario: Run a non-staggered stateful voice with freeze before from elapsed 0 to 100, then backward to -10, then switch it to a positive rate. Seek to -20 with the default state rebuild. Since a stored clock in the old rebuild reached 0, leave skips storing the sought marker. For a read before elapsed 0 after the seek, pastRunBack can then find the crossing from before the seek. The frozen step path should have no backward crossing since this seek.
- evidence: read
- severity: low
- fix:
- size: line
- cause: origin reuse optimization discards seek boundary
- confidence: sure

## A rate write can erase the time a state-preserving seek crossed a frozen endpoint
- where: src/engine/time/origin.ts:31 (leave)
- scenario: Run a stateful 100 ms voice with freeze after to mix time 20, seek its elapsed time to 200 with state: 'keep', then at mix time 30 change its rate from 1 to 2. The old clock from before the seek already accounts for origin 0, so leave skips saving the clock that followed the seek. keptEnd aborts because the last saved clock ends at 20 while the new clock is anchored at 30. A subject first probed after the rate write steps toward the new clock's extrapolated endpoint at -25 instead of stepping to the seek at 20.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: origin-only clock retention breaks endpoint history continuity
- confidence: sure

## Long-lived owners accumulate departed children’s coast records indefinitely
- where: src/engine/time/owner.ts:45 (Holding.left)
- scenario: With history disabled, keep a plain owner alive with an endless child and repeatedly cue short children that finish normally. Each later completion appends another pair to coasts, although only the latest coast is needed without a history read. The array grows for the lifetime of the owner and is copied on projection.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: coast history retained without a rewind horizon
- confidence: sure

## A reversing outer owner can turn an unreachable child time into a past deadline
- where: src/engine/time/owner.ts:66 (mixTime)
- scenario: Nest a paused owner under an owner running backward and resolve a child's anchored end to a local time ahead of the paused owner's reading. Inverting the paused clock returns Infinity. The recursive call interprets Infinity as an actual clock reading and the reversing outer clock maps it to negative infinity. Placement can clamp that to the child's finite start and end it immediately. The end should remain unresolved while the inner owner cannot reach it.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: function
- cause: unreachable sentinel fed into the next inverse clock
- confidence: sure

## Files read

src/engine/time/clock.ts
src/engine/time/origin.ts
src/engine/time/owner.ts

<!-- done: 8 findings, files read: 3 -->
