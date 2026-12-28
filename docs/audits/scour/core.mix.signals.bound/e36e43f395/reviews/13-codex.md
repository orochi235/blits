## The bound checker misses clipping by a signal that uses the sampling gap
- where: src/engine/mix/signals/bound-check.ts:51 (check)
- scenario: Give a moving ball a weight signal that returns 1 when setting.dt is positive, and probe its subject inside the ball on successive 16 ms frames. On the eighth frame move the ball just far enough that the subject is in the surrounding check ring. The ordinary unbounded signal would get a positive gap and contribute, but the checker leaves SampleSetting.dt at 0 and never warns that the bound clips it.
- evidence: read
- severity: low
- fix: src/engine/fold/weigh.ts
- size: function
- cause: the checker uses a fresh setting without the ordinary weight sampling gap
- confidence: sure

## A current-time projection advances a blend selector that was already read
- where: src/engine/mix/signals/blend.ts:98 (ownBlend)
- scenario: Use the stateful counter selector from the blend tests, which increments a setting.keep counter and returns the count divided by ten, with two different constant poses. Sync and probe a subject for its first read. Project mix.now and probe the same subject. The projection copies the counter at 1 but starts with an empty selector-read cache, so it selects at 0.2 while another live probe selects at 0.1. The current-time projection should match the live probe.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts
- size: design
- cause: copying a blend discards its sampled selector values even at the current frame
- confidence: sure

## Rebuilding a blend member can reset the selector when that member takes over
- where: src/engine/mix/signals/blend.ts:230 (blended)
- scenario: Probe a two-member blend with the setting.keep counter selector from the blend tests. Seek the second member to a visible point with default state rebuilding, then sync and probe while the first member still supplies the selector. The second member rebuilds its record and clears the shared entry. Fade the first member out and sync and probe again. The second member initializes the counter from scratch instead of continuing the blend's counter.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: design
- cause: selector state lives in member records and is shared only when newly initialized or restored by a mix seek
- confidence: likely

## A lane refill reruns a blend selector on unrelated input changes
- where: src/engine/mix/signals/blend.ts:148 (revision)
- scenario: Warm a lane-compatible two-member blend over several subjects, using a selector that counts calls and reads its own level. After a filled probe, set a different level used by a separate voice and probe again without syncing. The lane path calls the selector again for subjects it already read. The general path keeps their values because none of the selector's reporters changed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: lane cache revision uses the global input counter while general cache revision checks the selector's dependencies
- confidence: sure

## A read-ahead weight can reuse a selector value after its level changes
- where: src/engine/mix/signals/blend.ts:272 (blendedAhead)
- scenario: With lanes disabled, let the first member of a two-member blend throw once from its patch sampler, after the selector read, so the second member has yet to sample the subject. Change the selector's level from 0.25 to 0.75 in the same frame. Read the second member at an explicit visible time with a function patch that exposes setting.weight and supplies velocity. Its unsampled weight comes from blendedAhead, which returns 0.25 from the interrupted read. An ordinary probe would invalidate the selector and use 0.75.
- evidence: read
- severity: low
- fix:
- size: function
- cause: read-ahead cache hits check the frame without checking selector inputs
- confidence: likely

## A collapsed hard-edged around ball loses its center
- where: src/engine/mix/signals/around.ts:143 (around)
- scenario: Resize a ball with the documented hard-edge easing, { steps: 1, jump: 'start' }, down to radius 0 while a subject is exactly at its center. The general membership test and grid query still include that point, and the documented inclusive edge reads ease(0), which is 1. The signal returns 0 and the voice disappears even at that point.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the signal excludes zero radius while the bound includes it
- confidence: sure

## A current-time projection asks an already sampled finder again
- where: src/engine/mix/signals/bound.ts:129 (copyBound)
- scenario: Plot A and B and use a finder backed by a mutable selection of their indices. Sync and probe A while the finder returns A. Change the selection to B without syncing. Live membership stays on A for the frame, but project(mix.now) starts with no finder stamps, queries again, and shows B instead. The projection at the mix's own time should show the live frame's membership.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: current-frame copies carry the sampled ball but discard sampled finder membership
- confidence: sure

## A bounded general voice can retain collected subjects' records indefinitely
- where: src/engine/mix/signals/bound.ts:118 (confine)
- scenario: Keep an unlanable bounded voice and an unbounded general voice active in a lanes-enabled mix without history. Briefly probe batches of temporary object subjects inside the bound, then release host references. The bounded voice records every nonzero read in its strong map. The unbounded voice sets offWide, causing rebuildBounds to return before removing entries whose slots have been collected or reused. The bounded voice's map grows with the total subjects ever probed even when only a small batch is live.
- evidence: read
- severity: medium
- fix: src/engine/lanes/off.ts, src/engine/mix/hosts.ts
- size: function
- cause: the strong record map is pruned only when its bounds are needed for lane selection
- confidence: likely

## A lane fill repeats a blend read already made by a nested general probe
- where: src/engine/mix/signals/blend.ts:206 (blended)
- scenario: Warm a blend and an earlier lane-compatible function voice over several subjects. During a later fill, have the earlier voice's patch for A probe B, as in the bounded nested-probe test. B's nested probe takes the general path while the lanes are filling and reads the blend selector. When the outer fill reaches the blend for B, laneRead has no slot entry, and blended calls the selector a second time despite the same-frame subject entry. With no inputs changing, both reads should use the same selector value.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: lane cache misses ignore subject-keyed reads made on the general path
- confidence: likely

## Projecting past the first member's end loses the selector's progress at earlier events
- where: src/engine/mix/signals/blend.ts:230 (blended)
- scenario: Blend two finite patches ending at 50 and 100 ms, with the shorter patch first and a setting.keep selector that increments a counter and returns it divided by ten. Probe at 0, announce a mark for 25, and project 75. The intermediate read at 25 advances the counter on the first member's copy only. At 75 the first member has ended and the second uses its stale counter. Live probes at the same times carry the intermediate increment into the surviving member.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts
- size: design
- cause: projected members clone their kept state separately and selector sharing is disabled on projections
- confidence: likely

## Files read

src/engine/mix/signals/around.ts
src/engine/mix/signals/blend.ts
src/engine/mix/signals/bound-check.ts
src/engine/mix/signals/bound.ts

<!-- done: 10 findings, files read: 4 -->
