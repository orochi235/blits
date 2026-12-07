## A binding accepts a target in its type but every cue with one throws
- where: src/engine/voice/bind.ts:26 (bind)
- scenario: Call binding.cue with a patch and target: s => s === subject. The binding's signature accepts it, but the binding injects subjects and mix.cue refuses the resulting combination. The binding should expose a spec callers can actually cue, or apply the predicate to its one subject.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: binding omits subjects but leaves target
- confidence: sure

## Motion commands still act through a handle parked before its cue
- where: src/engine/voice/handle.ts:267 (VoiceHandle.to, push, set)
- scenario: Cue a spring on a mix with history, seek before its cue, then call h.to(subject, target, 50). Parking resets the voice to pending and sets parked, so the motion command reaches and mutates the patch before the voice exists on the selected timeline. Like weight, rate, and seek, the handle write should have no effect while parked.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: motion methods bypass the parked-handle guard
- confidence: sure

## Dropping a binding from an onWake callback misses the voice that woke it
- where: src/engine/voice/bind.ts:30 (bind)
- scenario: After syncing the mix, register an onWake listener that calls binding.drop(), then use binding.cue to start a looping voice. mix.cue inserts the voice and runs the listener before returning its handle. drop sees the voice but cannot recognize it because cued.add has not run. The binding ends up dropped with its new voice still playing, and neither a second drop nor mix.drop(subject) stops that voice.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: synchronous notification precedes binding registration
- confidence: sure

## Stop-due heap pruning retains retired voices until their old deadlines
- where: src/engine/voice/due.ts:172 (DueQueue.prune)
- scenario: Start a named spring, start a long fade on it, then replace it with a fresh spring using the same subject and tag. Repeat while syncing frames well before the old fades would have finished. Replacement retires each fading voice without changing its due token, so normal mix pruning removes it but the due heap retains it and counts it when growing its limit. The heap should discard the retired entries when compacting instead of growing with the number of replaced voices.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: line
- cause: heap compaction ignores done state
- confidence: sure

## The due queue holds an entire retired batch after a mix settles
- where: src/engine/voice/due.ts:81 (DueQueue.takeEvery)
- scenario: Fade a large batch of independent voices at rest with a deadline, then sync through the deadline so all are retired and the mix becomes inert. The last due batch stays in the queue's spare array after ordinary retirement removes the voices from the mix. Their records stay reachable until another due pass even if the mix remains idle indefinitely.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: reusable work array retains voice references after consumption
- confidence: sure

## Reusing handle options rewrites a recorded operation
- where: src/engine/voice/handle.ts:219 (VoiceHandle.seek, fade, rise)
- scenario: With a history tape, call h.fade(opts) with opts.over set to 400, then reuse the object by setting opts.over to 0 for another call. Seek before the first fade and play it again. The taped first fade now cuts immediately because its closure reads the reused options object. The replay should still run the original 400 ms fade. Seek state and rise duration are captured by reference in the same way.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: tape closure retains mutable options
- confidence: sure

## Handle writes from onWake replay out of order
- where: src/engine/voice/handle.ts:146 (VoiceHandle.weight setter)
- scenario: With history and after a sync, install a one-shot onWake listener that sets h.weight to 0.25, then set h.weight to 0.5 on a live voice. The outer write wakes the listener in changed(), after setting the value but before recording it. Live weight ends at 0.25, while the tape records 0.25 before 0.5, so replay ends at 0.5.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts
- size: function
- cause: reentrant wake fires before a handle write is recorded
- confidence: sure

## An explicit infinite start is mistaken for a cue on a sleeping mix
- where: src/engine/voice/cue.ts:91 (cue)
- scenario: On a synced unpaced mix, cue with start: Infinity. The specified start maps to Infinity, passes validation and sets waking even though the start was explicit. The next sync substitutes its finite timestamp for that start and plays the voice. An explicit time that cannot be reached should either leave the voice pending or be rejected by validation.
- evidence: read
- severity: low
- fix:
- size: line
- cause: waking sentinel conflates an explicit start with an omitted start
- confidence: sure

## A future replacement cue can cut voices before the first sync
- where: src/engine/voice/cue.ts:61 (cue)
- scenario: Before the first sync, cue a tagged voice for subject A, then cue a fresh spring for A with replaces set to that tag and start: 1000. Because mix.now is NaN, the greater-than test reports that the explicit start is not ahead. enter runs the replacement immediately and cuts the first voice. A replacement with a future start should be refused before changing the mix.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: future-start check compares with the unsynced NaN clock
- confidence: sure

## A retired motion handle can still return a reading for an explicit time
- where: src/engine/voice/handle.ts:288 (VoiceHandle.read)
- scenario: Probe a spring subject to create its motion run, then fade the whole voice out with over: 0. Calling h.read(subject, 20) on the done handle still reaches the patch's retained run and returns its value and velocity. The handle promises undefined once the voice is gone, and a paged-out handle already returns undefined for the same call.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: explicit motion reads bypass the done-state guard
- confidence: sure

## Cue validation accepts inherited channels the mix cannot address
- where: src/engine/voice/cue.ts:129 (fitsKit)
- scenario: Pass a kit built as an instance with an enumerable own x channel and a y channel exposed by a prototype getter, then cue a patch writing y. fitsKit finds it with the in operator, but the mixer assigns slots only to Object.keys(kit). Voice construction dereferences channels[undefined] while reading its lerp. The validator should reject the missing channel before voice construction.
- evidence: read
- severity: low
- fix:
- size: line
- cause: kit validation and slot enumeration use different membership rules
- confidence: sure

## A completed rate ramp keeps a frozen voice due on every frame
- where: src/engine/voice/due.ts:221 (dueOf)
- scenario: Cue a finite voice with freeze: 'after', ramp its rate from 1 to 2 before it ends, and continue syncing because other voices are playing. After the ramp and the final pass are over, the positive-rate voice stays frozen at its end, but its retained ramp object sends it through visitOne and schedule every frame. An equivalent voice with a constant positive rate drops out of the due queue once frozen.
- evidence: read
- severity: low
- fix:
- size: line
- cause: due calculation treats a retained ramp as an active ramp
- confidence: sure

## Files read
src/engine/voice/bind.ts
src/engine/voice/cue.ts
src/engine/voice/due.ts
src/engine/voice/handle.ts
<!-- done: 12 findings, files read: 4 -->
