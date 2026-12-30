## Legacy owned clocks lose backward seeks that kept subject state
- where: src/engine/time/old-clocks.ts:92 (stintsGiven)
- scenario: In an old stored session, a rate-1 owner runs a stateful child to elapsed 100 ms, then the child handle seeks to 0 with state: 'keep'. The child reaches a subject's 50 ms delay again at mix time 150. After conversion, both clocks exist but the second has sought: false and soughtBy: -Infinity. The rebuilt origin search therefore dates that subject to the first crossing at mix time 50, although the seek took the subject back before its start.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: owned legacy clock conversion discards seek boundaries
- confidence: likely

## Backdating a fade can hold a rise before that rise existed
- where: src/engine/time/clock.ts:155 (envelope)
- scenario: Start a full-weight voice, fade it at mix time 100 over 200 ms, and reverse the fade at 200 with rise({ over: 1000 }). At 300, backdate another 1000 ms linear fade to time 50. Its remaining share is 0.75, and the incoming envelope at 50 was still at full weight. Instead, heldBy sends time 50 to riseWeight, which clamps the rise's progress to zero and applies its starting share of 0.5, yielding 0.375.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rise applied before its start
- confidence: sure

## A completed step fade keeps a frozen mix from going inert
- where: src/engine/time/clock.ts:114 (envelopeClimbs)
- scenario: Cue a 100 ms patch with freeze: 'after' and fade: { in: 1000, ease: { steps: 1, jump: 'start' } }. After the voice freezes at its final pose, the fade has already been at full weight since its first frame and no later frame changes the pose. Mix.inert still stays false until the nominal 1000 ms fade ends, so a frame loop that sleeps on inert keeps running.
- evidence: read
- severity: low
- fix: src/engine/mix/signals/rests.ts
- size: function
- cause: remaining fade time used as a proxy for remaining weight changes
- confidence: sure

## Files read

src/engine/time/clock.ts
src/engine/time/history-range.ts
src/engine/time/old-clocks.ts
src/engine/time/stalls.ts

<!-- done: 3 findings, files read: 4 -->
