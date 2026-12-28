## Waking a rate change redates an earlier seek made while awake
- where: src/engine/time/stints.ts:443 (wokeStints)
- scenario: Seek a voice at mix time 100, let the mix sleep at that same reading, and change the voice's rate while it sleeps. On the next sync at mix time 200, the rate stint inherits soughtBy = 100 from the awake seek. Waking changes the rate stint's soughtBy to 200 even though the seek stint stays at 100. The historical cutoff now says the voice last sought at the wake, where it only changed rate.
- evidence: read
- severity: low
- size: function
- cause: equal timestamps used as seek identity
- confidence: sure

## A forward rate write inherits a backward write's unlimited reach
- where: src/engine/time/stints.ts:334 (add)
- scenario: With an owner running backward at local time 200, set its playing child's rate to 2. Turn the owner forward at the same mix time and set the child's rate to 3 before syncing again. The backward write applies from -Infinity, but its clock boundary is 200. The forward write matches that boundary and inherits -Infinity, so when the owner later runs below 200 the child keeps rate 3. The forward write should end at that boundary when rewinding, restoring rate 2.
- evidence: read
- severity: medium
- size: function
- cause: replacement inherits applicability from an earlier write with a different direction
- confidence: sure

## Undoing a wake can roll back stints from an earlier sleep
- where: src/engine/time/stints.ts:461 (undozed)
- scenario: Change a voice while the mix sleeps at 100 and wake it at 200. Pause the mix at 200 and change the voice during a second sleep. The next sync also reads 200. Restoring the second sleep's controls can walk across both sets of stints because both have since = 200 and an asleep snapshot. It restores the first sleep's change to mix time 100 even though that wake had already happened when the second sleep began.
- evidence: read
- severity: medium
- size: line
- cause: missing dozedStints cutoff when undoing a wake
- confidence: sure

## Refitting a staggered span moves a successor later even when its predecessor plays at the same rate
- where: src/engine/time/fit.ts:152 (layout)
- scenario: Cue A for 1,000 ms and B with default stagger share 0.5 in an unbudgeted span. B is initially due at 500 ms. At 200 ms, cue C after B. A still plays at its original rate, but the fit treats A as starting at the refit point and takes half of its 800 ms remaining, so B now starts at 600 ms. The documented halfway point in A's unchanged playback remains 500 ms.
- evidence: read
- severity: medium
- fix: src/engine/time/span-plan.ts
- size: design
- cause: stagger shares are measured from the refit point using only remaining duration
- confidence: sure

## Files read

src/engine/time/fit.ts
src/engine/time/limits.ts
src/engine/time/origin.ts
src/engine/time/span-clock.ts
src/engine/time/stints.ts

<!-- done: 4 findings, files read: 5 -->

