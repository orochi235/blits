## A keep-state seek to the exact frozen end makes the patch step again
- where: src/engine/time/origin.ts:96 (keptLocalEnd)
- scenario: Cue a stateful 100 ms patch with `freeze: 'after'` and probe through mix time 150, so its final step is at 100. At 150 call its handle's `seek(100, { state: 'keep' })`, then sync and probe at 160. The clock has stayed at or beyond the end since 100, so the kept state should stay frozen. The strict anchor comparison instead makes `endFor` fall back to the new clock's time for elapsed 100, which is 150. The patch receives another 50 ms of stepping. Seeking to 101 through the same call order preserves the original freeze time.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: exact-end anchors bypass keep-state history
- confidence: sure

## A frozen child can step to the first reverse crossing instead of the last
- where: src/engine/time/origin.ts:271 (ownedRunBack)
- scenario: Cue a stateful child with a 100 ms stagger and `freeze: 'before'` under a rate-1 owner. Probe at mix time 150, reverse the owner at 150, set it to rate 1 at 250, and reverse it again at 350. Sync at those times without probing the subject again until 450. The child crosses its stagger going backward at 200 and 400, and forward at 300. Its frozen state should step through 400. The search's first midpoint is 300, where elapsed equals the stagger, so it discards the entire later half and steps only through 200.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: bisection assumes monotone elapsed across rate changes
- confidence: sure

## Rewinding an owned rate write hides the clock that crossed a child's stagger
- where: src/engine/time/origin.ts:247 (clockAt)
- scenario: Cue a stateful child with a 150 ms stagger, `freeze: 'before'`, and rate 1 under a rate-1 owner. At mix time 100 set the child's rate to 2. Probe at 150, when its elapsed time is 200, and reverse the owner then. Sync and probe at 225. The child's elapsed time crossed 150 at mix time 175, while its owner's clock was at 125 and the child's rate was still 2. By the second probe `unfit` has restored the child's initial clock and moved the rate-2 segment into `later`. The historical lookup uses rate 1 across the bracket, seeing elapsed 150 at the first probe and less than 150 immediately after. The patch misses the 25 ms step it should receive before freezing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: historical clock lookup ignores displaced owned clocks
- confidence: sure

## An owner ramp can hide a reachable child mark at the edge of a remap plateau
- where: src/engine/time/owner.ts:77 (mixTime)
- scenario: Use an owner remap that maps elapsed 100 through 300 to child time 100, with linear sections from 0 to 100 and from 300 to 400. At mix time 0 cue the owner at elapsed 350 with rate -1, cue a child with `start: 100`, and ramp the owner to +1 over 400 ms. The owner reaches the plateau's upper edge at about mix time 58.6, then turns at elapsed 250. Query the child's start mark through mix time 100 just after installing the ramp. The lookup uses the plateau's lower edge at elapsed 100 because `owner.backs` is false for the reversing ramp. That edge is unreachable, so the mark is omitted even though the upper edge is reached in the requested window.
- evidence: read
- severity: medium
- fix: src/engine/time/clock.ts
- size: function
- cause: remap inversion uses the whole ramp's direction flag
- confidence: sure

## Files read

src/engine/time/origin.ts
src/engine/time/owner.ts
src/engine/time/span-clock.ts

<!-- done: 4 findings, files read: 3 -->
