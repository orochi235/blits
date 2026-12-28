## The within checker misses clipping when a weight uses the first sample's dt
- where: src/engine/mix/signals/bound-check.ts:37 (check)
- scenario: Cue a looping voice at time 0 with an explicit ball and weight `(_s, { dt }) => dt > 0 ? 1 : 0`. Plot a subject just outside the ball and let the diagnostic first encounter it at the eighth frame, after the cue time. An ordinary first sample there would get a positive gap from the voice's start, but the checker leaves the new SampleSetting's dt at zero. The bound clips the contribution without the expected warning.
- evidence: read
- severity: low
- fix: src/engine/fold/weigh.ts
- size: function
- cause: diagnostic leaves the first-sample gap uninitialized
- confidence: sure

## Projecting the current frame advances a stateful blend selector again
- where: src/engine/mix/signals/blend.ts:98 (ownBlend)
- scenario: With lanes off, blend constant poses 0 and 10 using a selector that returns `++setting.keep(owner, () => ({ n: 0 })).n / 10`. Sync and probe a subject once, then call `project(m.now).probe(subject)` with no intervening change. The live probe reads 1 and a second live probe reuses that selector result. The projection copies the already-advanced keep state but creates an empty blend cache, runs the selector from n = 1 and reads 2. The current-time projection is documented to read what probe does.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts
- size: function
- cause: current-frame copy drops the selector sample while carrying its resulting state
- confidence: sure

## A projected blend loses selector progress when its first member finishes on the way
- where: src/engine/mix/signals/blend.ts:230 (blended)
- scenario: Cue a blend of a short and a long finite patch with a selector that increments a counter in keep state from the first sample. Probe after starting, announce a mark before the short member ends, and project to after that member has retired while the long member is still playing. The warm read at the mark advances the short member's copy of the counter. The long member's record is copied independently and the projected read never shares the updated selector state, so the long member takes over from an older counter. Playing through the same mark and then sampling with only the long member left keeps the progress made at the mark.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts
- size: design
- cause: projection copies selector state per member and disables state sharing between the copies
- confidence: likely

## Using around as a blend selector cuts off the first member outside the ball
- where: src/engine/mix/signals/bound.ts:102 (confine)
- scenario: Plot a subject at x = 5 and blend two constant patches writing 10 and 20 on a sum channel, using `m.around({ x: 0, r: 2 })` as the selector. The selector returns 0 there, which should give the first member its full share and yield 10. Because each member's internal weight points to the selector, confine gives both members its ball as an automatic bound. The fold skips both and yields the rest pose.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: line
- cause: automatic bounds treat a blend selector as each member's final weight
- confidence: sure

## The within checker omits the patch state a signal is documented to receive
- where: src/engine/mix/signals/bound-check.ts:51 (check)
- scenario: Use a stateful patch that initializes each subject's state to true and a weight `(_s, { state }) => state === true ? 1 : 0`. Give it a within ball that excludes a subject just beyond the edge. Normal sampling supplies true from the initialized record, but the diagnostic never assigns either the existing state or an initial state to its setting. The sampled subject silently fails the clipping check even though its real signal reads 1.
- evidence: read
- severity: low
- fix: src/engine/voice/records/held.ts
- size: function
- cause: diagnostic setting leaves out patch state
- confidence: sure

## A retired blend keeps its selector cache alive through a retained handle
- where: src/engine/mix/signals/blend.ts:106 (unjoin)
- scenario: With history and lanes off, run an unnamed finite blend over an object subject and retain one handle to inspect completion. Let every member retire, then call `drop(subject)` and release the host's reference. The retired blend is absent from the voices that drop visits, but its handle still reaches the blend's last-read `subject` through the retired voice. Repeating this with fresh temporary subjects and retaining completion handles retains one object per blend. On a mix keyed by strings, the retired cache retains every sampled key instead.
- evidence: read
- severity: low
- fix: src/engine/mix/move.ts
- size: function
- cause: last-member retirement removes the member without releasing cached selector reads
- confidence: sure

## Files read

src/engine/mix/signals/around.ts
src/engine/mix/signals/blend.ts
src/engine/mix/signals/bound-check.ts
src/engine/mix/signals/bound.ts

<!-- done: 6 findings, files read: 4 -->
