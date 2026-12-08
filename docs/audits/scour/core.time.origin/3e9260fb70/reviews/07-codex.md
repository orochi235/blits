## A ramp from forward to reverse loses the subject’s backward crossing
- where: src/engine/time/origin.ts:68 (canRunBack, ranBackOn)
- scenario: Ramp a live stateful voice from rate 1 to -1 over 100 ms. Starting at elapsed 100, it reads 125 at the turn and crosses stagger 110 going backward about 89 ms after the ramp starts. The backward-crossing lookup rejects this ramp entirely, so the subject cannot step to its start at the crossing before freezing there. The same classification lets leave discard such a completed clock when its other retention conditions allow it.
- evidence: read
- severity: medium
- fix: src/engine/time/clock.ts
- size: function
- cause: backward-leg detection ignores the ramp target and assumes crossings are below the anchor
- confidence: sure

## An owner turning forward can lose a child’s second crossing of its frozen end
- where: src/engine/time/origin.ts:218 (crossing)
- scenario: A child starting at owner time 0 freezes after 90 ms. Probe it after its first end, then at owner time 100 ramp the owner from -1 to 1 over 100 ms. Probe at the turn, when the child is live again at elapsed 75, then after the owner passes 90 going forward. timeWith returns the earlier downward crossing of 90 on that ramp, which crossing rejects, so the child never takes the final stateful step to the second end.
- evidence: read
- severity: medium
- fix: src/engine/time/clock.ts
- size: function
- cause: a single inverse root is tested for a direction it may not satisfy
- confidence: sure

## An owned subject freezes at the beginning of a pause at its start edge
- where: src/engine/time/origin.ts:284 (ownedRunBack)
- scenario: Pause an owner at elapsed 100 while its child, which freezes before, has a subject with stagger 100. Probe at the pause, let 50 ms pass without probing, then set the owner’s rate to -1 and probe below the edge. The subject is eligible to step throughout the pause while its raw time is exactly zero. The search treats equality as already crossed and returns the previous probe time, dropping those 50 ms of stateful stepping.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the search uses the forward edge of an equality interval for a backward departure
- confidence: sure

## A nested remapped owner converts a reverse crossing using the forward edge
- where: src/engine/time/owner.ts:77 (mixTime)
- scenario: Let a top-level owner turn backward from elapsed 100 while its nested owner has local rate 1 and a four-step remap over 0–100 ms. A child with start 0 and stagger 50 reaches its backward exit at the upper edge of the remap’s 50 plateau, near nested time 75. Its end lookup converts through nested time 50 because only the nested owner’s local rate is checked. The automatic fade is stamped about 25 ms late even though the composed clock already reached the exit.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: remap inversion ignores the direction of ancestor clocks
- confidence: sure

## Refitting after a backdated fade uses the span’s new rate before it applied
- where: src/engine/time/span-clock.ts:91 (readingAt)
- scenario: Run a queue span at rate 1 through mix time 100 with one long child playing and a second child waiting behind it. Set the span rate to 2 at 100, then fade the first child with `{ at: 80, over: 0 }`. Retirement refits at mix time 80. The span read extrapolates the new rate back to elapsed 60, so the second child can be placed at span time 60 even though the span read 80 at the first child’s departure.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts
- size: function
- cause: historical fit reads use the current anchor and rate
- confidence: sure

## Files read

src/engine/time/origin.ts
src/engine/time/owner.ts
src/engine/time/span-clock.ts

<!-- done: 5 findings, files read: 3 -->
