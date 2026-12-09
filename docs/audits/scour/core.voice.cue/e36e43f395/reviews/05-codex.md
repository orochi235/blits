## A wake listener can drop a binding before its new voice is tracked
- where: src/engine/voice/bind.ts:30 (bind)
- scenario: A host registers a mix onWake listener that disposes an emitter by calling its binding's drop. The emitter cues an indefinite patch on an idle mix. The cue inserts the voice and dispatches the wake listener before returning its handle to bind. The listener drops the subject but misses the voice, then the binding records its handle after it has already been dropped. The indefinite voice remains cued and the binding cannot cut it on another drop.
- evidence: read
- severity: medium
- fix: src/engine/voice/bind.ts
- size: function
- cause: bound handle registered after synchronous wake dispatch
- confidence: sure

## A bound cue accepts a target predicate that it always rejects
- where: src/engine/voice/bind.ts:10 (Binding.cue)
- scenario: An emitter passes a typed voice spec with a target predicate to its own binding. The binding adds subjects and forwards the predicate, so checkCue throws for giving both. The signature should refuse the incompatible field at compile time.
- evidence: read
- severity: low
- fix: src/engine/voice/bind.ts
- size: design
- cause: binding exposes the targeting option it replaces
- confidence: sure

## A replayed sleeping cue can stay pending forever
- where: src/engine/voice/cue.ts:306 (recue)
- scenario: With taped history on an idle mix, sync at two times, read inert, and cue an untimed voice. Before the waking sync, seek back before the cue. Play the tape through the cue and advance again. The saved initial start is still Infinity because the original voice never woke. The mix can consume its waking flag while the voice is parked, and recue inserts the pending voice without restoring the mix's waking flag. The voice then has no finite start and never plays.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: replay restores the pending voice without rearming its wake
- confidence: likely

## A completed motion handle hides reads its patch can still answer
- where: src/engine/voice/handle.ts:324 (VoiceHandle.read)
- scenario: Cue the same tween patch for the same subject on two voices in one mix, start its motion and probe, then cut one voice while the other keeps the subject's motion live. The patch's read still returns its position and velocity, but read on the completed handle returns undefined even with an explicit voice time. The handle contract delegates motion reads to the patch, and readOf has a completed-motion path for this case.
- evidence: read
- severity: low
- fix: src/engine/voice/handle.ts
- size: line
- cause: read uses the guard for writes to active voices
- confidence: sure

## Canceled future cues retain their voice graphs until the old start time
- where: src/engine/voice/due.ts:251 (popDue)
- scenario: A host queues a scene's staggered upcoming cues by explicit start time, then cancels the scene with zero-duration fades and discards its handles. On a mix without history, syncing sweeps those voices out of the mix but leaves their old future entries in the due heap. The heap still holds the voices, patches and subjects until the original start times or more pushes trigger pruning. If the now-inert mix stops syncing, it retains them indefinitely.
- evidence: read
- severity: medium
- fix: src/engine/voice/due.ts, src/engine/voice/fade.ts
- size: design
- cause: canceled heap entries retain strong references and expire only by time or push pressure
- confidence: sure

## A blend can leave its first member playing when the second fails axis validation
- where: src/engine/voice/cue.ts:217 (checkPatch)
- scenario: Blend two patches with a shared axes option for a position vector written only by the first patch. The preflight accepts both patches and the first starts playing. The second throws from axisWeights in the Voice constructor because it does not write position. The refused blend should leave no members playing, as the blend preflight promises.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/voice/voice.ts
- size: function
- cause: axis validation runs only during voice construction
- confidence: sure

## A motion ignores angle wrapping on a vector with a rest-less component
- where: src/engine/voice/cue.ts:282 (motionChannel)
- scenario: Cue a tween from [350, 0] to [10, 1] on a vector made with vec([angle(), last<number>()]). The last component gives the vector no rest. motionChannel returns before installing turnsOf, so the tween travels through 180 degrees at its midpoint instead of taking the short path through 360 degrees on the angle axis.
- evidence: read
- severity: low
- fix: src/engine/voice/cue.ts
- size: function
- cause: vector motion configuration depends on the combined rest
- confidence: sure

## A blend replayed after its members retired loses its membership list
- where: src/engine/voice/cue.ts:306 (recue)
- scenario: Cue a finite blend with a signal that keeps per-subject state. Let both members retire, seek before the blend cue, and play it again. Retirement removed the members from the blend's list. Live recue inserts the voices into the mix but does not put them back in that list. On replay, a signal keep cannot share its state with sibling members or move all of them off lanes, unlike the original run.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/mix/signals/blend.ts
- size: function
- cause: live cue replay omits blend registration
- confidence: sure

## Files read

src/engine/voice/bind.ts
src/engine/voice/cue.ts
src/engine/voice/due.ts
src/engine/voice/handle.ts

<!-- done: 8 findings, files read: 4 -->
