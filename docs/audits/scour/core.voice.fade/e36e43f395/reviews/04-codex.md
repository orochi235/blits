## A subject fade is silently ignored during a whole-voice fade
- where: src/engine/voice/fade.ts:49 (fadeVoice)
- scenario: While a voice over two subjects is fading over 500 ms, call `fade({ subject: a, over: 0 })` before the ramp ends. The next probe still gets the fading contribution on a, the same as on b. Handle.fade documents that a subject fade can still start during a whole-voice fade.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: whole-voice fading state gates subject fades
- confidence: sure

## A second replacement using the same patch can erase the first subject's inherited velocity
- where: src/engine/voice/replaces.ts:60 (replace)
- scenario: Cue a replacement spring on a with a 50 ms stagger and a tagged predecessor moving on a. Before a first runs, cue a second replacement using that spring patch on b, with its own tagged predecessor. Both replacement subjects pass the fresh-run check. The second motion.lend call replaces the patch's entire table. When a's stagger ends it starts at the spring's own velocity, losing the velocity inherited at its cue.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts
- size: design
- cause: patch-wide loan table overwritten by each cue
- confidence: sure

## A replacement replay can inherit speed from a subject that has already faded out
- where: src/engine/voice/replaces.ts:49 (replace)
- scenario: With a tape, probe a spring on a, start a 50 ms subject fade on a and keep the spring voice playing on b. Sync past the fade end, then cue a replacement spring on a. Live playback has parted a and lends it nothing. Seek back to a frame while the fade ran and project across the replacement cue. The projection leaves the completed ramp in parts and never marks a as parted. The replacement's velocity lookup can still see a as reached and inherit the old moving run.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/values/motion/easing/velocity.ts
- size: function
- cause: replay treats finished subject ramps as eligible velocity sources
- confidence: likely

## A drop can relink a subject's old record through an onWake listener
- where: src/engine/voice/drop.ts:57 (drop)
- scenario: With lanes disabled, probe a subject reached by a stateful patch, sync again, and drop it with an onWake listener that probes the subject. The drop deletes the chain and wakes the listener before deleting the voice record. The listener builds a current chain from that old record. The rest of drop deletes the record from the voice's store but leaves the newly linked chain intact, so later probes can keep using its old state instead of meeting the subject afresh.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: wake notification in the middle of drop teardown
- confidence: sure

## Fading an unrelated subject can reset a different voice's spring
- where: src/engine/voice/fade.ts:127 (part)
- scenario: Cue the same spring patch on a and then on b in a second voice. Probe a after retargeting it. Call `second.fade({ subject: a, over: 0 })`, as a host broadcasting a subject removal across handles might. The second voice never named a, but it is the patch's current owner. The fade calls motion.release on a, clearing the retargeted run still used by the first voice. The first voice should continue its stretch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: subject fade skips named membership before releasing shared motion state
- confidence: sure

## A rise can put a sleeping frame loop back to sleep before the weight recovers
- where: src/engine/voice/fade.ts:405 (beginRise)
- scenario: Probe a settled spring whose target differs from channel rest. Start a 100 ms fade, sync 50 ms into it, then reverse it with `rise({ over: 100 })`. On the next sync, the spring itself is still settled and the voice is live, so `mix.inert` can return true while the rise is still moving its weight. A loop that sleeps on inert can stop with the spring's contribution below its full value.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/rests.ts
- size: line
- cause: active rise omitted from the inert check
- confidence: sure

## Reversing a manual fade loses the voice's frozen state until a sync
- where: src/engine/voice/fade.ts:402 (beginRise)
- scenario: Let a finite patch with `freeze: 'after'` reach its frozen state, call `fade({ over: 100 })`, then reverse the fade with `rise({ over: 0 })`. The handle immediately reports live, even though the patch is still past its end and the canceled fade should leave it playing as if it had never faded. A subsequent sync has to put the handle back in the frozen state.
- evidence: read
- severity: low
- fix:
- size: function
- cause: rise restores only pending or live
- confidence: sure

## Files read

src/engine/voice/drop.ts
src/engine/voice/fade.ts
src/engine/voice/replaces.ts

<!-- done: 7 findings, files read: 3 -->
