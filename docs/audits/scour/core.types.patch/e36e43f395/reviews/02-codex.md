## Tween.set does not preserve velocity as its inherited contract promises
- where: src/types/motion.ts:52 (Moving.set)
- scenario: Halfway through a linear tween from 0 to 100 over 1000 ms, call set(subject, 75) and read at that voice time. The new stretch takes another 1000 ms to cover 25 units, so the velocity drops from 100 to 25 units per second instead of remaining at 100. Tween inherits the same velocity-preservation claim as spring and glide.
- evidence: read
- severity: medium
- fix: src/types/motion.ts
- size: line
- cause: tween inherits a spring and glide velocity guarantee
- confidence: sure

## Spring.to and Tween.to omit the sleeping-mix timing rule
- where: src/types/motion.ts:175 (Spring.to), src/types/motion.ts:200 (Tween.to)
- scenario: Let a subject land, observe mix.inert as true, then retarget without an explicit time and sync after a long gap. Both to methods go through the same doze queue as push and set, so the new stretch starts at the next sync rather than the latest frame stated for to. A caller relying on the documented time will expect motion during the gap.
- evidence: read
- severity: medium
- fix: src/types/motion.ts
- size: line
- cause: retarget docs duplicate only part of the default timing rule
- confidence: sure

## The speed-settling option omits a channel restriction
- where: src/types/motion.ts:80 (MotionOptions.settleOn)
- scenario: Create an unbounded glide with settleOn set to 'speed' and cue it on a quaternion channel. The option describes an unbounded glide as eligible and predicts a speed-based stop, but cue rejects it because quaternion motion uses a channel space. The same restriction applies to a zero-stiffness spring using speed settling.
- evidence: read
- severity: low
- fix: src/types/motion.ts
- size: line
- cause: option docs describe the motion law restriction but omit cue-time channel validation
- confidence: sure

## A copied wave can silently drop the channels named by its new options
- where: src/types/patch.ts:242 (Patch.wave)
- scenario: Build a wave with depth for x, then copy it with a wave options object whose depth names y in the same kit. The documented wave-only change makes at emit y, but the copy still declares writes for x, so mix folding drops y. A caller following the documented copy pattern gets no wave on y.
- evidence: read
- severity: medium
- fix: src/types/patch.ts
- size: line
- cause: copy contract omits the need to keep writes aligned with depth
- confidence: sure

## A hold does not defer seek on a mix attached to a shared transport
- where: src/types/watch.ts:163 (Hold)
- scenario: Attach a mix to a shared transport, call its watched entry's hold(), then call the mix's seek. The hold wrapper calls the original Mix.seek immediately, which throws because seeking a shared clock must go through the transport. The blanket claim that the listed mix calls wait for free implies this seek is queued.
- evidence: read
- severity: low
- fix: src/types/watch.ts
- size: line
- cause: hold contract omits shared transport ownership
- confidence: sure

## Setting.elapsed can be negative on a forward finite voice
- where: src/types/patch.ts:72 (Setting.elapsed)
- scenario: Cue a forward function patch with a remap window of [-100, 100] and sample the start of the pass. The patch receives elapsed = -100 from the remapped source time, despite the type documentation reserving negative elapsed for backward voices with no end. A patch that uses the documented sign test to detect backward playback misclassifies this cue.
- evidence: read
- severity: medium
- fix: src/types/patch.ts
- size: line
- cause: elapsed documentation describes voice time without accounting for remapped source time
- confidence: sure

## Watching removes pull's capacity bound for iterable subjects
- where: src/types/watch.ts:62 (Watched.watch)
- scenario: Pull from a generator into a column with room for one subject. Unwatched, pull stops after the second yield and throws its capacity error. Watched, the wrapper exhausts the generator before calling pull, so a very large generator is needlessly materialized and an unbounded generator never reaches the capacity error. This violates watch's documented transparency.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts
- size: function
- cause: watcher eagerly spreads the iterable before capacity validation
- confidence: sure

## Watched subjects linger through frames with no reads
- where: src/types/watch.ts:69 (Watched.subjects)
- scenario: Watch a mix, probe an unnamed subject once, then call sync three times without probing or pulling. subjects() still returns the subject even though the host did not read it in either of the last two frames. It can remain held until a later read rotates the sets or watching stops.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts
- size: function
- cause: subject sets rotate on reads instead of frame boundaries
- confidence: sure

## Hold.step cannot always advance a paused mix
- where: src/types/watch.ts:182 (Hold.step)
- scenario: Sync a mix, set its own rate to zero, then take a hold and call step(16). When the underlying clock has no scheduled movement, hostAhead cannot find a timestamp 16 mix milliseconds ahead, so step throws instead of advancing one frame as its contract states. Calling step before the first sync also throws.
- evidence: read
- severity: low
- fix: src/types/watch.ts
- size: line
- cause: step documentation omits its initialization and clock requirements
- confidence: sure

## Files read

src/types/motion.ts
src/types/patch.ts
src/types/watch.ts

<!-- done: 9 findings, files read: 3 -->
