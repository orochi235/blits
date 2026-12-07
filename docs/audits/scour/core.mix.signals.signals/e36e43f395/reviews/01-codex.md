## A follower's wake time in one mix freezes the same follower in another
- where: src/engine/mix/signals/follow.ts:38 (gapOf)
- scenario: Reuse one slew over a level in two mixes with independent clocks. Let one sleep, change the level, and resume that mix at time 60000 while the other is at 300. The resumed mix sets the shared wake time to 60000, so the other mix takes zero-length steps until its own clock passes 60000 despite having separate kept state.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/signals.ts, src/engine/mix/mixer.ts
- size: design
- cause: wake timestamp shared by signal identity
- confidence: sure

## Another mix's reads can make a moving follower look steady
- where: src/engine/mix/signals/signals.ts:45 (steadyAt)
- scenario: Reuse one slew over a level in two mixes. Let A be partway through a rise at time 100, then let B, already at the target, read at time 200. A advances to 200 without sampling its subject and asks inert. B has supplied the read stamp for time 200 and A's moving stamp is still 100, so A can sleep while its follower still needs to run.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/follow.ts, src/engine/mix/signals/rests.ts
- size: design
- cause: steadiness stamps shared across mixes
- confidence: sure

## A late subject starting from an explicit value can leave its follower asleep
- where: src/engine/mix/signals/follow.ts:92 (slew), src/engine/mix/signals/follow.ts:144 (lag)
- scenario: Use a reported input returning 1 and a follower with from: 0 on a settled voice. On one frame probe a subject whose follower has already landed, then a new subject. The new subject returns 0 without marking the follower as still moving. The landed subject's read satisfies steadyAt, so inert can stop the loop while the new subject is still at 0.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: initial return skips movement accounting
- confidence: sure

## A lane blend reads the same signal again when its value is NaN
- where: src/engine/mix/signals/blend.ts:99 (laneRead)
- scenario: A lane blend with two members uses a signal that returns NaN while its source is unavailable. The first member caches NaN and the second treats that share as a cache miss, calling the signal again for the same subject and frame. A stateful or counted signal exposes the extra call, while the general path honors the cached read.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts
- size: function
- cause: cache miss represented by a valid cached result
- confidence: sure

## A blend shares patch-private kept state between its members
- where: src/engine/mix/signals/blend.ts:119 (shareKept)
- scenario: Use the same patch in two blend members, with the patch using setting.keep under a shared owner key to count its own steps. Have the blend's signal also use keep under a different key. The initial signal read aliases the whole kept map across the two member records, so their patches use and mutate the same counter for that subject instead of each starting with its own counter.
- evidence: read
- severity: medium
- fix: src/engine/voice/setting.ts
- size: design
- cause: sharing the whole record map instead of the signal's entries
- confidence: sure

## A blend keeps its last general-path subject alive after drop
- where: src/engine/mix/signals/blend.ts:84 (blended)
- scenario: Probe an object subject with lanes disabled, drop the subject, then keep the blend alive without probing a replacement. Drop deletes the subject from the cache store and invalidates the frame, but the blend's separate strong subject field still retains the dropped object.
- evidence: read
- severity: low
- fix: src/engine/voice/drop.ts
- size: line
- cause: last-subject fast path survives cache deletion
- confidence: sure

## The first atRest call can contradict the pose already given by probe
- where: src/engine/mix/signals/rests.ts:13 (atRest)
- scenario: With lanes disabled, probe a non-rest pose weighted by a callback returning 1, change the callback's backing variable to 0, then call atRest for the first time in this mix, in the same frame. The probe skipped storing the stamp because restStamps did not exist, so atRest folds with weight 0 and reports rest for a pose the caller just saw away from rest.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: probe stamps are enabled by the first atRest call
- confidence: sure

## A gate ignores new input on later frames of a paused clock
- where: src/engine/mix/signals/follow.ts:181 (gate)
- scenario: Probe a gate over level(0), pause with rate = 0, then set the level to 1, sync at a later host timestamp and probe. The mix explicitly starts a fresh frame for weight signals when its time stands still, but gate skips the threshold update because setting.timestamp repeats, so it stays off until mix time advances.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: mix timestamp used as a frame identifier
- confidence: sure

## A scale easing can move a clamped endpoint or erase NaN
- where: src/engine/mix/signals/signals.ts:267 (scale)
- scenario: Scale an offset over 0..100 with { curve: { steps: 4, jump: 'start' } }. At -10 the scale returns 0.25 despite promising 0 at and below the start. A custom curve returning 0.5 also turns a NaN input into 0.5 despite the documented NaN passthrough.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: applying the curve to endpoint and invalid readings
- confidence: sure

## An accepted finite scale range can overflow and lose its upper half
- where: src/engine/mix/signals/signals.ts:262 (scale)
- scenario: Scale a signal over -1e308..1e308. Both endpoints pass validation, but their difference is Infinity, so a midpoint reading of 0 maps to 0 and the upper endpoint maps to NaN instead of 0.5 and 1 respectively.
- evidence: read
- severity: low
- fix:
- size: function
- cause: overflowing range subtraction
- confidence: sure

## Collected mixes leave entries in the global input sleeper set
- where: src/engine/mix/signals/signals.ts:71 (sleepers)
- scenario: Repeatedly create a mix weighted by a constant level, let it report inert, then discard it without another sync or a level change. The mix can be collected, but each weak reference remains strongly held by the module-level set. The set keeps growing until an input eventually reports a change.
- evidence: read
- severity: low
- fix:
- size: function
- cause: dead weak references are drained only by input changes
- confidence: sure

## A paused mix can stay non-inert after an input change has been sampled
- where: src/engine/mix/signals/rests.ts:64 (steadyWeight)
- scenario: Pause a mix whose weight is a level and let one sync settle the rate change. Before asking inert, set the level and then keep syncing at later host times and probing. Because the mix never registered as asleep, the input change does not stir it. The paused syncs start new frames but do not call move, which is the only path that catches up mix.inputs. The mix keeps reporting non-inert even though the level has settled and the clock is stopped.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/mix/move.ts
- size: function
- cause: paused frames do not acknowledge the input generation
- confidence: sure

## atRest can replace a probe's answer with a newer lane fill
- where: src/engine/mix/signals/rests.ts:15 (atRest)
- scenario: Once lanes alone serve a subject, probe a non-rest pose weighted by level(1), then set the level to 0 and call atRest before the next sync. linked prepares the lanes again because the input generation changed, and atRest returns rest from the new fill. The public method promises to answer for the pose already handed to the caller in this frame.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: lane answer uses the latest fill instead of the probe's pose
- confidence: sure

## Files read

src/engine/mix/signals/blend.ts
src/engine/mix/signals/follow.ts
src/engine/mix/signals/reading.ts
src/engine/mix/signals/rests.ts
src/engine/mix/signals/signals.ts

<!-- done: 13 findings, files read: 5 -->
