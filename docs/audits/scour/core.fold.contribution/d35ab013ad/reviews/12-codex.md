## Advancing before the first post-seek probe drops capped steps already on the tape
- where: src/engine/fold/contribution.ts:504 (tick)
- scenario: With lanes disabled, use a step counter, stepMs 10, maxDt 20 and snapshots 200 ms apart. Probe at 0, 40, 80, 100 and 120. The count at 100 is six. Seek back to 100, then sync to 110 before probing again. The subject is still on its time-0 snapshot. Because the sampled time is now 110, the restore gate ignores the retained batches through 100 and the new probe runs only ticks 100 and 110, returning two. It should reconstruct the six completed steps through 100, then take the new tick at 110 for a count of seven.
- evidence: read
- severity: medium
- fix: src/engine/fold/step-batches.ts
- size: function
- cause: historical batch replay requires the first probe to land at the sought time
- confidence: sure

## Rebuilding a voice erases capped batches still needed to seek into its prior state
- where: src/engine/fold/contribution.ts:53 (rebuild)
- scenario: With lanes disabled, use a step counter, stepMs 10, maxDt 20 and snapshots 200 ms apart. Sync every 10 ms and probe the subject only at 0 and 100, where the count is two. At 120 seek the voice handle to 0 with the default rebuild and probe it. Now seek the mix to 100 and probe. The time-0 snapshot still belongs to the old state, but its batch was deleted by the rebuild. The fallback treats the intervening syncs as reads and returns ten instead of two.
- evidence: read
- severity: medium
- fix: src/engine/fold/step-batches.ts, src/engine/history/seek/seek.ts
- size: design
- cause: the batch log holds only the latest rebuild generation
- confidence: sure

## Capped seek replay gives historical steps the destination frame's weight
- where: src/engine/fold/contribution.ts:553 (tick)
- scenario: With lanes disabled, use stepMs 10, maxDt 20 and snapshots 200 ms apart. Have each step add setting.weight to state. Use a time-based weight of 0.5 through time 40 and 1 afterward. Probe at 0, 40 and 80, then advance and seek back to 80. Live play adds 0.5 twice at the first batch and 1 twice at the second, for a state of three. Replay reconstructs both batches but uses the destination frame's weight of 1 for all four callbacks, producing four.
- evidence: read
- severity: medium
- fix: src/engine/fold/step-batches.ts
- size: design
- cause: restoring a batch restores its step times but leaves its callback weight at the destination value
- confidence: sure

## Seek replay replaces a reduced-motion step with ordinary fixed ticks
- where: src/engine/fold/contribution.ts:241 (contribution)
- scenario: Use lanes false, stepMs 10, maxDt 20, a 200 ms snapshot interval and the supported dynamic reduce callback. A patch counts its step calls. Probe at 0 with reduction off, at 40 with it on, and at 50 with it off again. Live play made one reduced step at 40 and one fixed tick at 50, for a count of two. After advancing and seeking to 50 with reduction off, the time-0 snapshot has only the fixed batch ending at tick 5 in its log. Replay runs ticks 4 and 5, omits the reduced callback at 40, and passes 10 for both step gaps. A patch that snaps its state when given the reduced gap of Infinity loses that snap.
- evidence: read
- severity: medium
- fix: src/engine/fold/step-batches.ts
- size: design
- cause: variable reduced-motion callbacks advance the fixed cursor without recording the callback that advanced it
- confidence: sure

## A retarget with a remap window that starts inside the patch jumps on its first sample
- where: src/engine/fold/contribution.ts:265 (contribution)
- scenario: With lanes disabled, probe a subject at x = 0, then cue a 1000 ms linear keys voice to x = 100 with from: 'current' and remap: { window: [200, 600] }. Probe at the new voice's start. The captured base is 0, but the first keys read uses phase 0.2, so the pose jumps to 20. The retarget should start at the captured pose, as specified in docs/decisions.md.
- evidence: read
- severity: medium
- fix: src/values/motion/key-segment.ts
- size: design
- cause: remapped source phase bypasses the captured starting pose
- confidence: sure

## Files read

src/engine/fold/contribution.ts
src/engine/fold/step-batches.ts

<!-- done: 5 findings, files read: 2 -->
