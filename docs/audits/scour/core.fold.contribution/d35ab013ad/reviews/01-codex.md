## A bounded voice can wait forever for a subject to settle outside its bound
- where: src/engine/fold/contribution.ts:91 (contribution)
- scenario: With lanes disabled, probe a subject while it is inside a bounded function-patch voice, then fade the voice with `at: 'rest'` and no deadline. Move the subject outside the bound before the patch would next return its rest value, and continue probing outside. With no step, input recording, or current-base capture, the bound skips the patch entirely. The subject never increments `restedCount`, so the fade cannot complete through the all-seen-subjects-settled check.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: bound fast path skips rest detection
- confidence: sure

## Leaving a weight bound can move the entire role later in the fold
- where: src/engine/fold/contribution.ts:91 (contribution)
- scenario: With lanes disabled, cue a bounded patch as the first member of a role, then an unrelated voice, then another member of the same role. Probe a subject outside the first member's bound. The early null return drops that member from the role, so its second member places the role after the unrelated voice. A zero-weight member is supposed to retain the role's position. With an order-sensitive channel such as a rotation, the remaining two contributions give a different pose.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: bound fast path drops zero-weight role member
- confidence: sure

## Two atRest calls can disagree in the same frame with a gap-dependent weight
- where: src/engine/fold/contribution.ts:658 (read)
- scenario: Disable lanes and cue a constant non-rest patch with a weight signal that returns 1 when `setting.dt > 0` and 0 otherwise. Probe at time 0, sync to a later time, and call `atRest(subject)` twice without a probe at the later time. The first call samples with the positive gap and answers false. The second call finds the cached delta and weighs it with `dt = 0`, answering true although the inputs and frame are identical.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/rests.ts
- size: function
- cause: dry fold reweighs with an artificial gap
- confidence: sure

## A remapped retarget starts at the wrong mix-time speed
- where: src/engine/fold/contribution.ts:570 (slopeFor)
- scenario: Take two poses of a moving numeric channel, then cue a 100 ms keys patch from current with a linear remap of length 200 ms over the full 100 ms source window. At voice rate 1, slope capture uses one source millisecond per mix millisecond, and the key reader bends the curve to that source-time slope. The remap actually runs its source at half speed, so the subject leaves at half its measured mix-time speed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: slope conversion omits the retarget's own source remap
- confidence: sure

## Seek catch-up skips updates made through setting.keep
- where: src/engine/fold/contribution.ts:323 (ahead)
- scenario: Use a fixed-step patch with declared state and increment a second counter obtained from `setting.keep` in every step. Without sends, host reads, or maxDt, play past a snapshot, seek back to it, then probe at a time where at least as many steps are due as the old live record had taken. The fast path takes the old declared state and tick count but retains the snapshot's older kept counter. Those ticks are skipped, leaving the two counters inconsistent.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cached step state excludes kept values
- confidence: sure

## Fixed-step callbacks read the sampling frame's elapsed time and pass at every tick
- where: src/engine/fold/contribution.ts:393 (tick)
- scenario: Cue a forward looping patch with a 100 ms pass and a 25 ms fixed step. Have its step accumulate `setting.elapsed` or count intervals whose `setting.pass` is 0. Syncing and probing once at 125 ms hands all five steps the elapsed time and pass for 125 ms, even though the earlier steps carry timestamps in pass 0. Probing every 25 ms hands those same ticks different values and gives different declared state.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: per-tick timestamp paired with frame-time clock fields
- confidence: sure

## A channel named __proto__ disappears from a blank pose
- where: src/engine/fold/blank.ts:24 (Pose)
- scenario: Create a kit with a computed own channel named `['__proto__']` and a numeric rest, and probe without voices. The constructor's assignment invokes the inherited prototype setter and ignores the number, so the pose lacks the own numeric field and reading it gives the object's prototype.
- evidence: read
- severity: low
- fix: src/engine/fold/fold.ts
- size: function
- cause: inherited prototype setter intercepts channel initialization
- confidence: sure

## An owner's stateful weight keeps its future state after a mix seek back
- where: src/engine/fold/weigh.ts:156 (ownerBase)
- scenario: Enable history and give an owner a weight signal that increments a per-subject counter from `setting.keep`, using that counter to drive its child's weight. Probe the child over several recorded frames and seek back to an earlier one. The owner reads through its own subject record, but ownerBase never snapshots that record. The seek's no-snapshot path retains the live kept counter, and the next weight read starts from the later count.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: owner weight path omits record snapshots
- confidence: sure

## Motion history under an owner ignores rewinds inside the retained window
- where: src/engine/fold/weigh.ts:100 (leastSince)
- scenario: Play a motion under an owner and change the motion's target at child time 200, before the retained history window. Arrange for the child's clock to read 300 at the window's start, then seek the owner back so the child reads 100 during the window. The child horizon remains 300 because the owned branch only samples the start of the window. This lets the motion prune the stretch before the target change even though the retained window still contains a read that needs it.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: horizon ignores control changes on owned clocks
- confidence: sure

## Pulling an unrelated channel can erase a retarget's measured speed
- where: src/engine/fold/contribution.ts:568 (slopeFor)
- scenario: Probe a subject's moving x channel in two frames, then use a later pull that only writes y. Cue x from current and sample it for that subject. The two newest samples now consist of the y-only pull and a whole pose. The slope lookup discards x because the pull has no x, despite the two whole poses with enough data to measure its speed. The retarget leaves at the authored curve's speed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: sample pair selected before checking channel coverage
- confidence: sure

## Files read

src/engine/fold/blank.ts
src/engine/fold/contribution.ts
src/engine/fold/weigh.ts

<!-- done: 10 findings, files read: 3 -->
