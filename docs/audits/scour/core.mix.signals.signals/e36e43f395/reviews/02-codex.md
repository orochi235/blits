## Blend keeps the last object subject alive after it is dropped
- where: src/engine/mix/signals/blend.ts:84 (blended)
- scenario: Probe a large object as the last subject of a long-lived blend with lanes off, then call drop on it and stop probing the blend. Drop removes its per-subject cache entry, but the blend's fast cache still holds the object strongly until another subject is read. Dropping the subject should release that reference.
- evidence: read
- severity: low
- fix: src/engine/voice/drop.ts
- size: line
- cause: fast cache bypasses drop cleanup
- confidence: sure

## Blend state can restart when the first reader already keeps patch state
- where: src/engine/mix/signals/blend.ts:117 (shareKept)
- scenario: Start a two-member blend at 0.5 with a signal that only begins using setting.keep after a host toggle. Let both patches keep their own state before the toggle. After it, the first member accumulates signal state, but the second already has a map so it receives none of that state. Fade the first member out and the second restarts the blend signal instead of continuing it.
- evidence: read
- severity: medium
- size: design
- cause: shared state depends on member record initialization
- confidence: sure

## Waking one mix can stop a follower moving in a different mix
- where: src/engine/mix/signals/signals.ts:62 (wokenAt), src/engine/mix/signals/follow.ts:39 (gapOf)
- scenario: Reuse one slew over a level in two independent mixes. Let A sleep at rest, change the level, then wake A at mix time 60000 while B is at 200. B takes zero-sized slew steps until its clock reaches 60000 because A overwrote the shared wake timestamp. B should continue taking steps on its own clock.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: design
- cause: mix wake time stored on the signal
- confidence: sure

## One mix's follower reads can make another mix sleep while it is still moving
- where: src/engine/mix/signals/signals.ts:50 (steadyAt), src/engine/mix/signals/follow.ts:34 (note)
- scenario: Reuse a slew over a level in two mixes. Let A read zero, then set the level to one. Probe B for the first time at 216 so it starts on one. Sync A to 216 and ask inert before probing A. B's read is mistaken for A's read, so A can sleep with its last displayed pose at zero even though its next probe would begin moving.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/rests.ts
- size: design
- cause: follower progress shared across mixes
- confidence: sure

## The first atRest call after a probe can answer for a different pose
- where: src/engine/mix/signals/rests.ts:13 (atRest)
- scenario: With lanes disabled, probe a nonresting patch weighted by a host variable of 1, change the variable to 0, then call atRest for the first time. No stamp was recorded by the earlier probe because the store is allocated on the first atRest call. The second fold returns true although the pose just returned to the host was nonresting.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: rest cache initialized after the first probe
- confidence: sure

## A gate ignores input changes while the mix clock is paused
- where: src/engine/mix/signals/follow.ts:181 (gate)
- scenario: Probe a gate over level(0) with thresholds 0.4 and 0.6, pause the mix, set the level to 1, sync and probe again. The gate keeps returning 0 because it already saw the same mix timestamp, even though the new frame reads a value above the on threshold. The input should switch the gate on without waiting for the clock to advance.
- evidence: read
- severity: medium
- size: function
- cause: hysteresis update keyed to mix time
- confidence: sure

## Nested projections clear the outer projection's motion context
- where: src/engine/mix/signals/reading.ts:7 (reading)
- scenario: A patch sampled by a projected pose synchronously probes another prebuilt projection, then the outer fold samples a motion patch. The inner probe's finally block restores live defaults, so the remainder of the outer probe can commit motion state and loses its historical cut. The outer read should retain its own context after the inner probe returns.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: function
- cause: global read context reset instead of restored
- confidence: sure

## A custom scale curve can turn a missing reading into a weight
- where: src/engine/mix/signals/signals.ts:267 (scale)
- scenario: Scale an input that returns NaN with a valid custom easing such as u => u < 0.5 ? 0 : 1. The easing sees NaN and returns 1, so the signal produces full weight in a case where scale expressly promises to preserve NaN.
- evidence: read
- severity: low
- size: function
- cause: easing applied to NaN
- confidence: sure

## Abandoned sleeping mixes leave entries in the global input registry
- where: src/engine/mix/signals/signals.ts:71 (sleepers)
- scenario: Repeatedly create a mix with a frozen voice weighted by a constant level, let it go inert, then discard the mix without another sync. Garbage collection releases each mix, but the registry retains each WeakRef until some input somewhere reports a change. If levels stay constant, dead entries accumulate indefinitely.
- evidence: read
- severity: low
- size: design
- cause: weak references held in an unswept strong set
- confidence: sure

## An input-triggered lane refill reuses an old blend reading
- where: src/engine/mix/signals/blend.ts:101 (laneRead)
- scenario: Probe a registered subject after its blend is running on lanes, set the blend's level to a different value, and probe again before syncing. The level change invalidates the lane fill, but the new fill keeps taking the previous shares because the blend cache only checks the mix frame. The fill should read the changed input once and use its new shares.
- evidence: read
- severity: medium
- size: function
- cause: lane blend cache ignores input invalidation
- confidence: sure

## A blend's stateful signal can make two patches share private state
- where: src/engine/mix/signals/blend.ts:117 (shareKept)
- scenario: Blend two instances of the same function patch at an even split using a signal that calls setting.keep on its first read. Both member records receive the first member's whole keep map. If the patch calls setting.keep with itself as its key and increments a counter, the second voice continues the first voice's count instead of starting its own.
- evidence: read
- severity: medium
- size: design
- cause: signal sharing aliases patch state
- confidence: sure

## A frozen voice lets the ticker sleep through a scheduled fade
- where: src/engine/mix/signals/rests.ts:77 (still)
- scenario: Freeze a completed voice with a constant weight, then schedule handle.fade({ at: 1000, over: 100 }) while the mix clock is at 200. The ticker wakes for the call, but its next frame sees a frozen voice and sleeps before 1000 because still ignores the scheduled out time. The fade waits indefinitely unless something else wakes the mix.
- evidence: read
- severity: medium
- size: line
- cause: frozen shortcut ignores pending fade
- confidence: sure

## atRest can refill lanes before checking the last probed pose
- where: src/engine/mix/signals/rests.ts:14 (atRest)
- scenario: With a registered subject fully served by lanes, probe a nonzero patch with a level weight of 1, then set the level to 0 and call atRest before a new probe. Linking refills the lanes with weight 0 and the lane fast path returns true, even though the last probed pose still has the nonzero patch contribution.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: lane fast path bypasses the probe snapshot
- confidence: sure

## Scale can return NaN for a finite endpoint
- where: src/engine/mix/signals/signals.ts:262 (scale)
- scenario: Call scale with from = -1e308 and to = 1e308 and read it when its input equals to. The normalization divides Infinity by Infinity and gives NaN, even though the documented endpoint result is 1 and both bounds pass validation.
- evidence: read
- severity: low
- size: function
- cause: normalization overflows before dividing
- confidence: sure

## Files read
src/engine/mix/signals/blend.ts
src/engine/mix/signals/follow.ts
src/engine/mix/signals/reading.ts
src/engine/mix/signals/rests.ts
src/engine/mix/signals/signals.ts

<!-- done: 14 findings, files read: 5 -->
