## Pose creation loses the receiver of a channel's copy method
- where: src/engine/fold/blank.ts:31 (blanks)
- scenario: Define a custom object-valued channel whose copy(v) returns this.lerp(v, v, 0), with a lerp that returns a fresh value. mix.pose() and a probe without an output object throw because copy is called as a property of the copies array and this.lerp is undefined. A probe into a caller-provided object invokes channel.copy with the channel as receiver and succeeds.
- evidence: read
- severity: medium
- fix: src/engine/fold/blank.ts
- size: line
- cause: unbound channel method stored in an array
- confidence: sure

## Pose creation moves a rested __proto__ channel to the front
- where: src/engine/fold/blank.ts:29 (blanks)
- scenario: Create a kit with x: sum() followed by a computed ['__proto__']: sum() key. Object.keys(mix.pose()) returns ['__proto__', 'x'] even though pose() promises channel rests in kit order.
- evidence: read
- severity: low
- fix: src/engine/fold/blank.ts
- size: line
- cause: special property defined before the kit-order initialization loop
- confidence: sure

## Turning reduced motion off replays steps a reduced-motion sample already covered
- where: src/engine/fold/contribution.ts:186 (contribution)
- scenario: Set stepMs to 10 and supply a reduce callback that follows the user's motion preference. Sample a live stateful patch at mix times 0 and 10 normally, 30 with reduced motion, and 40 after switching it off. The reduced sample advances stepped to 30, but leaves ticks at 1. The next probe invokes fixed steps stamped 20, 30, and 40. Only 40 is after the last state advance. A patch that sends on fixed steps delivers events for 20 and 30 after already advancing through 30 in its reduced-motion sample.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: fixed-step tick count is not reconciled with the last variable-step advance
- confidence: sure

## Fixed-step catch-up uses a new rate to rewrite elapsed times before the rate change
- where: src/engine/fold/contribution.ts:412 (tick)
- scenario: Cue a looping patch at mix time 0 with stepMs 10. Sync to 20, set the voice rate to 2, and sync and probe at 30. A step that adds setting.elapsed into its state gets elapsed values 0, 20, and 40. With a probe at 20 before the rate write, the same grid ticks see 10, 20, and 40. The first tick happened on the original clock, and exact catch-up should leave the same state in both runs.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/time/origin.ts
- size: design
- cause: historical tick timestamps are mapped through only the current clock
- confidence: sure

## Repeated probes in one frame advance an off-lane weight signal twice
- where: src/engine/fold/contribution.ts:138 (contribution)
- scenario: Disable lanes and cue a looping patch with a weight signal that accumulates setting.dt in an object obtained through setting.keep and returns that total divided by 1000. Probe at time 0, sync to 100, then probe the same subject twice without syncing. Both signal calls add 100 ms, and the second probe doubles the weight despite both probes reading the same subject and frame.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/subject/subject.ts
- size: design
- cause: the delta cache is checked after the signal runs
- confidence: sure

## A bounded role member can position its role before its stagger has run out
- where: src/engine/fold/contribution.ts:92 (contribution)
- scenario: With lanes disabled, use a text channel that concatenates contributions. Cue a role member A with a 100 ms stagger, within a ball and weighted by a zero signal. Cue an ordinary voice X next, then an active member B of A's role. Probe a subject outside the ball before A's stagger ends, without freeze-before. The bound shortcut returns a zero-weight role member for A before checking whether A has started, so the fold returns BX. Removing the bound keeps the same zero weight and lets the start check omit A, so the fold returns XB.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: line
- cause: the outside-bound shortcut bypasses the start check for role membership
- confidence: sure

## Scrubbing a stateful voice at a paused mix time grows its send log without bound
- where: src/engine/fold/contribution.ts:457 (logSend)
- scenario: Enable history, pause the mix and repeatedly seek a single live stateful voice to different positions with state rebuild, probing the same subject each time. Each rebuild appends a zero-count marker even when the patch never sends and the rebuilds share one transport frame. The log's age cutoff cannot remove them while mix time stands still.
- evidence: read
- severity: low
- fix: src/engine/fold/contribution.ts
- size: function
- cause: rebuild markers never coalesce and expiration uses mix time alone
- confidence: sure

## Numeric keys on a __proto__ channel vanish from the voice delta
- where: src/engine/fold/contribution.ts:261 (keyed)
- scenario: Use a numeric sum channel under a computed ['__proto__'] key and cue a keys patch with a stop { ['__proto__']: 10 }. With lanes disabled, keyed passes a plain empty object into readKeys. Its write to __proto__ invokes the inherited setter, which ignores the number. The fold therefore never receives the numeric contribution, unlike a function patch returning the same computed own key. A from-current base has the same property problem when it stores the sampled value.
- evidence: read
- severity: low
- fix: src/engine/fold/contribution.ts, src/values/motion/patch.ts, src/engine/lanes/pull/trail.ts
- size: function
- cause: dynamic channel names are assigned through inherited object properties
- confidence: sure

## A retarget under a newly started remapped owner leaves at the wrong speed
- where: src/engine/fold/contribution.ts:550 (clockSpeed)
- scenario: Probe a moving scalar in two consecutive frames, then start an owner at the current mix time with a remap from 0 to 1000 over 1000 ms using easeOutQuad. Cue a from-current child and probe at the owner's exact start. The slope conversion uses the owner's average remap speed of 1 at time zero, while the clock immediately to the right of that edge runs at 2. The child therefore leaves at twice the recorded mix-time speed.
- evidence: read
- severity: low
- fix: src/engine/fold/contribution.ts, src/values/motion/easing/remap.ts
- size: function
- cause: slope conversion uses the remap's exterior derivative at the entry edge
- confidence: likely

## A changed level reweights a cached function result computed at the old weight
- where: src/engine/fold/contribution.ts:145 (contribution)
- scenario: With lanes disabled, cue a patch on a sum channel whose at returns { x: 10 * setting.weight }, weighted by level(0.5). The first probe gives 2.5. Set the level to 1 and probe again in the same frame. The signal is read at 1, but the old delta of 5 is reused and folded at full weight. Sampling the patch with the new weight would give 10.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/subject/subject.ts
- size: function
- cause: the cached delta does not account for the weight supplied to at
- confidence: sure

## A level on an owner stays stale after the level changes between probes
- where: src/engine/fold/weigh.ts:138 (ownerBase)
- scenario: With lanes disabled, give an owner a level initially at 0.5 and cue a constant child writing 10 to a sum channel. Probe, set the level to 1, and probe the same subject again before the next sync. The child still contributes 5 because ownerBase reuses the first level read. With the same level directly on the child, the second probe contributes 10.
- evidence: read
- severity: medium
- fix: src/engine/fold/weigh.ts, src/engine/subject/subject.ts
- size: function
- cause: the owner signal cache ignores reported input changes
- confidence: sure

## A dry fold overwrites the weight reported for an already-probed subject
- where: src/engine/fold/contribution.ts:700 (read)
- scenario: With lanes disabled, cue a constant patch with a signal returning 1 when setting.dt is positive and 0 otherwise. Probe at a later mix time and confirm weightOf(subject) is 1. Call atRest for the first time in that mix, in the same frame. Because the earlier probe had no rest-stamp store, atRest dry-folds the cached delta with dt set to 0 and overwrites held.weight with 0. weightOf now reports 0 for a probe that contributed at full weight.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: the dry read publishes a new weight computed with a synthetic gap
- confidence: sure

<!-- A broad documentation search surfaced excerpts from prior audit artifacts. I did not open those artifacts or consult this round's other review. -->

## Files read

src/engine/fold/blank.ts
src/engine/fold/contribution.ts
src/engine/fold/weigh.ts

<!-- done: 12 findings, files read: 3 -->
