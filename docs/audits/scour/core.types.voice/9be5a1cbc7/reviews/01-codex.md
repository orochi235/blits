## The documented store load policy loses older frames at a paused mix time
- where: src/types/history.ts:50 (HistoryStore.load)
- scenario: A mix paused at time 100 records several frames within its host-time retention window, which later page out after playback resumes. A store following the documented rule returns only the latest frame at or before 100, plus later records. After prepare(100), seek({ frame }) for an earlier frame at 100 fails because coverFrame needs the record with that exact seq.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: time-only load contract for frame-indexed restores
- confidence: sure

## SpanSpec accepts a remap that span always rejects
- where: src/types/voice.ts:410 (SpanSpec)
- scenario: mix.span({ duration: 500, remap: { window: [0, 500] } }) type-checks because SpanSpec inherits OwnerSpec.remap, then throws in Mixer.span before creating the span.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: unsupported owner option inherited by specialized owners
- confidence: sure

## History revivers cannot return specs with host-typed weight signals
- where: src/types/history.ts:27 (HistoryOptions.revive)
- scenario: A mix with a host containing pressure cues a described voice with a Signal<Subject, { pressure: number }> weight. Its reviver returning the same typed spec fails under strictFunctionTypes because VoiceSpec<any, any> defaults the host to unknown and the signal requires a typed host. The same spec is accepted by the typed mix's cue.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: reviver erases subject and pose types but retains the unknown host default
- confidence: sure

## One priority field controls both budgets when spans nest
- where: src/types/voice.ts:414 (SpanSpec.priority)
- scenario: A child span needs a required budget for fitting its own children but should yield as a weak child of an outer span. Setting priority to required makes Fitting use required for the inner budget and makes the outer fit claim required for that child too. Omitting the field gives the inner budget strong and the outer claim weak, leaving no way to specify the two independently.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: design
- cause: child hint and span budget share one property
- confidence: sure

## A fitted voice's documented initial seek is reset to zero
- where: src/types/voice.ts:138 (VoiceSpec.seek)
- scenario: Cue a 1,000 ms patch with seek: 250 as a child of a span with room for it. The initial fit replaces the pending child's anchorElapsed with 0 unless it skips the child, so the patch starts at its first frame instead of 250 ms in.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: function
- cause: pending child layout discards the cue's initial elapsed
- confidence: sure

## Owner hits are documented on the same clock as child starts even with a remap
- where: src/types/voice.ts:393 (OwnerSpec.hits)
- scenario: Give an owner a linear remap with window [0, 1000] and length 500, a child with start: 500 and a hit with at: 500. The child starts 250 ms into the owner, while the hit uses the owner's unremapped clock and is due at 500 ms, assuming the owner is still playing. The hits comment says both times count on the same clock.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: hit documentation conflates the owner clock and the remapped child clock
- confidence: sure

## The shared handle promises fade modes that owner handles reject
- where: src/types/voice.ts:566 (Handle.fade)
- scenario: Calling fade({ at: 'rest' }) or fade({ subject: player }) on the handle returned by owns or span type-checks under the documented handle contract. fadeVoice throws for both because an owner may only take a whole-owner fade.
- evidence: read
- severity: medium
- fix: src/types/mix.ts, src/types/arc.ts
- size: design
- cause: one fade signature serves voices and owners with different capabilities
- confidence: sure

## An owner's weightOf can return a nonzero weight before any subject is probed
- where: src/types/voice.ts:580 (Handle.weightOf)
- scenario: Start an owner of steady weight 0.5 and a child, then ask owner.weightOf for a subject before probing it. The owner path computes its current envelope and returns 0.5, while the handle documentation promises the last probed weight and zero for an unprobed subject.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: owner weight is evaluated directly instead of read from a probe record
- confidence: sure

## An explicit read time can return a function patch value for an excluded subject
- where: src/types/voice.ts:607 (Handle.read)
- scenario: Cue a function patch with at and velocity for subjects: [alice], then call handle.read(bob, 100) while it plays. The explicit time bypasses frameOf and fnRead calls both patch callbacks for Bob with missing subject state. The documented read is undefined before the voice meets the subject, and a patch using state can throw.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/velocity.ts
- size: function
- cause: explicit elapsed bypasses subject eligibility
- confidence: sure

## Reading a backward infinite function voice loses its current frame
- where: src/types/voice.ts:607 (Handle.read)
- scenario: Cue a looping 1,000 ms function patch with velocity and rate: -1, then sync and probe the subject 100 ms into backward playback. The patch plays at elapsed -100, but handle.read(subject) returns undefined because frameOf replaces every negative elapsed with NaN. Giving read an explicit -100 bypasses frameOf and returns the reading.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts
- size: line
- cause: frame lookup treats valid negative playback time as an unmet stagger
- confidence: sure

## Timed fade documentation leaves out the immediate zero-duration case on a sleeping mix
- where: src/types/voice.ts:567 (Handle.fade)
- scenario: Leave a static voice on a mix whose inert getter has returned true, then call fade({ over: 0 }) before syncing again. beginFade sets the waking flag but retires the voice immediately, so its state is done before the next sync even though the handle documentation says the fade counts from that next sync.
- evidence: read
- severity: low
- fix:
- size: line
- cause: next-sync wording includes the synchronous retirement path
- confidence: sure

## Files read

src/types/history.ts
src/types/voice.ts
<!-- done: 11 findings, files read: 2 -->
