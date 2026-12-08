## An owned frozen subject can stop stepping at an earlier backward crossing
- where: src/engine/time/origin.ts:271 (ownedRunBack)
- scenario: Probe a stateful child with `freeze: 'before'` and stagger 100 at mix time 120, when its owner's clock reads 120. Reverse the owner there, run forward again at 160 when it reads 80, and reverse again at 200 when it reads 120. Probe at 240 when it reads 80. The bisection first samples mix time 180, where the clock is exactly 100 on the forward leg, and discards everything after 180. The child's final step stops at the backward crossing at 140 instead of the latest backward crossing at 220.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: function
- cause: bisection assumes the whole stepping interval is monotone
- confidence: sure

## A frozen child can miss its latest end crossing when both crossings follow its last probe
- where: src/engine/time/origin.ts:198 (endOrigin)
- scenario: Probe a stateful 100 ms child with `freeze: 'after'` at 50 under a unit-rate owner. Run the owner forward to 120, backward to 80, then forward again, with the next probe at mix time 200. The end crossings are at mix times 100 and 180. Since the first crossing is after the last probe, the early return skips the search and steps the child only to 100. The child's final frozen state should step through 180.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts
- size: line
- cause: latest-crossing search is gated on the first crossing preceding the last step
- confidence: sure

## A kept child seek can freeze state at a prior visit to the same owner time
- where: src/engine/time/origin.ts:91 (keptEnd)
- scenario: Probe a stateful 100 ms child with `freeze: 'after'` at mix time 50. Turn its unit-rate owner back at 90, then forward at 110 when its clock reads 70. At mix time 120 the owner reaches 80 again. Seek the child to elapsed 110 with `state: 'keep'` and probe at 130. The seek crosses the child's end at mix time 120, but `keptEnd` translates owner time 80 to its first visit at mix time 80 and the final step stops there.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts
- size: design
- cause: a historical local seek boundary loses its mix-time occurrence
- confidence: sure

## Frozen-end stepping uses the wrong edge of a plateau when two clocks run backward
- where: src/engine/time/origin.ts:224 (crossing)
- scenario: Give an owner a remap whose child time stays at 100 over owner elapsed 100 through 300. Cue a 100 ms child at local 0 with rate -1, initial seek 200 and `freeze: 'after'`. At mix time 320 probe while the child is inside its pass, then turn the owner backward at unit rate. The child reaches elapsed 100 again at mix time 340, when the owner enters the plateau from elapsed 300. Probe at 570, after the owner has left the plateau. The crossing search always inverts the remap at its forward edge and steps the child through mix time 540, when the owner leaves the plateau at elapsed 100.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts
- size: function
- cause: remap inversion discards the direction of the historical owner crossing
- confidence: sure

## Restoring a child clock makes backward-crossing reads extrapolate across its intervening rate change
- where: src/engine/time/origin.ts:248 (clockAt)
- scenario: Cue a stateful child with stagger 100 and `freeze: 'before'` under a unit-rate owner. At owner time 50 double the child's rate. Probe at mix time 100 and then reverse the owner at unit speed. The child reaches stagger 100 on the way back at mix time 125, when the owner reads 75. Sync and probe at 160, when the owner reads 40 and `unfit` has restored the child's original clock anchored at 0. Each historical read of child-local time 40 through 100 selects that original clock, including the part above 50 when rate 2 was in force. The frozen subject receives no final step from mix time 100 to 125.
- evidence: read
- severity: medium
- fix: src/engine/time/span-clock.ts
- size: design
- cause: historical clock selection assumes the active anchor follows all remembered clock segments
- confidence: sure

## A reversing owner's ramp can hide a reachable child start mark
- where: src/engine/time/owner.ts:77 (mixTime)
- scenario: Remap an owner's elapsed 0 through 400 onto child time 0 through 400 with a plateau at child time 100 from owner elapsed 100 through 300. Place a child at local start 100 and give it a sufficiently long pass. When the owner reads 400, set its rate to -1 and then ramp to +1 over 800 ms. The owner reaches the plateau at elapsed 300 on the backward leg and turns at elapsed 200 while still on it. A marks query spanning that arrival misses the child's start because `owner.backs` is false for the sign-changing ramp, so `mixTime` tries to reach the plateau's forward edge at elapsed 100 and returns Infinity.
- evidence: read
- severity: medium
- fix: src/engine/time/owner.ts
- size: function
- cause: one ramp-wide direction selects the inverse before checking either leg
- confidence: sure

## Files read

src/engine/time/origin.ts
src/engine/time/owner.ts
src/engine/time/span-clock.ts

<!-- done: 6 findings, files read: 3 -->
