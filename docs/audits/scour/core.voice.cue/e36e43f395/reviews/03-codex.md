## A bound cue accepts a target predicate in its type and then throws
- where: src/engine/voice/bind.ts:10 (Binding.cue)
- scenario: Call `bind(mix, subject).cue({ patch, target: () => true })`. TypeScript accepts the spec, but the binding passes both the predicate and its injected subjects to `mix.cue`, which rejects the call. The bound spec should exclude options it cannot use.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: bound cue omits subjects only
- confidence: sure

## A parked handle can mutate its motion before the cue is replayed
- where: src/engine/voice/handle.ts:267 (VoiceHandle.to, push, set)
- scenario: Cue a spring on a history-enabled mix, seek back to before its cue, and call its handle's `to` before that cue is played again. Parking leaves the voice pending, so the motion write reaches the patch even though the handle's other writes are ignored until the cue. The patch can queue the new target and play it when the cue comes back.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: motion methods bypass the cued-voice guard
- confidence: sure

## Dropping a binding from an onWake listener misses the cue that woke it
- where: src/engine/voice/bind.ts:30 (bind)
- scenario: On an idle mix, register an `onWake` listener that calls the binding's `drop()`, then cue an indefinite voice through the binding. `mix.cue` publishes the voice and calls the listener before returning its handle. The binding's drop skips the voice because its handle has yet to be added to the WeakSet. The voice stays live after the binding has been permanently dropped.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: wake fires before the binding tracks the voice
- confidence: sure

## A future replacement can cut the old voice before the first sync
- where: src/engine/voice/cue.ts:60 (cue)
- scenario: Before the first sync, cue a tagged voice with the default start of 0, then cue a spring with the same subject, `replaces` set to the tag and `start: 500`. The comparison with the mix's NaN clock accepts the replacement and `enter` cuts the earlier voice immediately. The replacement contract requires refusing a start ahead of the cue.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: future start compared against uninitialized clock
- confidence: sure

## Heap pruning retains retired voices with future fade deadlines
- where: src/engine/voice/due.ts:168 (DueQueue.prune)
- scenario: Repeatedly cue a tagged motion, start a long fade, and replace it immediately with a fresh motion on the same subject. Replacement directly retires the fading voice without changing its due token. Its future entry survives pruning, which only checks tokens, so the heap grows with retired voices and retains their patches and subjects until their old fade deadlines.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: pruning ignores done state
- confidence: sure

## A pending rate ramp reports NaN while its start anchor is unresolved
- where: src/engine/voice/handle.ts:160 (VoiceHandle.rate)
- scenario: On a synced mix, cue a voice whose start waits on a mark that has yet to appear and call `h.ramp(2, 100)`. Reading `h.rate` gets the fallback start of Infinity and passes it to a ramp anchored at Infinity, so the rate calculation evaluates Infinity minus Infinity and returns NaN. The ramp applies from the start, where the rate is still its initial value.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pending rate uses a possibly infinite clock time
- confidence: sure

## Mutating a handle options object changes the recorded operation on replay
- where: src/engine/voice/handle.ts:219 (VoiceHandle.seek, fade, rise)
- scenario: On a taped mix, pass `{ over: 100 }` to `h.fade`, then reuse the object and change `over` to 0. The live fade uses 100 ms, but a seek back followed by replay uses the mutated 0 and cuts the voice immediately. The same reference capture affects rise duration and a seek's rebuild choice.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: tape closures capture mutable options
- confidence: sure

## A handle write can wake the host before the write is recorded on tape
- where: src/engine/voice/handle.ts:145 (VoiceHandle.weight and other recorded setters)
- scenario: On an idle taped mix, register an `onWake` listener that immediately syncs to a later host time, then set the handle's weight. The live write happens on the old frame but `changed` reaches `noted` and calls the listener before recording, so the tape stamps the write at the later frame. Replaying between those times has the old weight.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts
- size: function
- cause: handle writes lack a wake hold through recording
- confidence: sure

## Reusing a cue spec changes which new subjects an existing voice reaches
- where: src/engine/voice/cue.ts:31 (cue)
- scenario: Cue with a spec whose `target` selects one group, probe a subject in that group, then assign a different predicate to the spec and cue again. When the first voice meets a new subject it uses the second predicate, while its previously met subject keeps its old answer. The public contract fixes each voice's predicate at its cue.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: voice keeps caller's mutable spec by reference
- confidence: sure

## A blend can leave its first member running when a later member's anchor is refused
- where: src/engine/voice/cue.ts:187 (checkPatch)
- scenario: Blend two patches with member names `first` and `second` and a shared `anchor: { start: { after: 'second' } }` in a mix without those names. The blend preflight passes. The first cue enters and waits for the second; the second cue fails placement validation because it waits on itself. The caller gets an exception and no handles, but the first member remains in the mix despite the blend's all-member preflight.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/engine/time/place.ts
- size: design
- cause: blend preflight omits member placement validation
- confidence: sure

## A finished motion handle still reads its former patch at an explicit time
- where: src/engine/voice/handle.ts:288 (VoiceHandle.read)
- scenario: Probe a spring on a subject, cut the voice with `fade({ over: 0 })`, and call `h.read(subject, 0)`. The done voice still has its patch and the motion path forwards the explicit time to the known subject's stretch. The handle contract says this read returns undefined once the voice is gone, which the function-patch path does return.
- evidence: read
- severity: low
- fix:
- size: line
- cause: motion reads bypass the cued-voice guard
- confidence: sure

## Files read
src/engine/voice/bind.ts
src/engine/voice/cue.ts
src/engine/voice/due.ts
src/engine/voice/handle.ts

<!-- done: 11 findings, files read: 4 -->
