## The minimum store load can omit state needed by an earlier frame at the same mix time
- where: src/types/history.ts:52 (HistoryStore.load)
- scenario: Use history with inputs and a patch declaring a host field in reads. Record the field as 1 at time 90, pause at 100 without changing it, and change it to 2 for the second paused frame at 100. Resume and let those records page out. A store implementing the documented minimum for prepare(100) returns both frame records at 100 but only the host record at 100. Projecting the first paused frame cannot see the record with value 1. The host record with value 2 is past the sequence cut, so projection falls back to the current host instead of reconstructing the recorded value.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/engine/history/tape/project.ts
- size: design
- cause: timestamp-only predecessor contract for sequence-based reads
- confidence: sure

## A generic voice handle accepts fade options that an owner rejects
- where: src/types/voice.ts:466 (OwnerHandle)
- scenario: Pass mix.owns({}) to a helper taking Handle<string> that calls handle.fade({ at: 'rest' }). OwnerHandle extends Handle, so the helper and its call typecheck. fadeVoice then throws because an owner has no subject or rest fade. The public handle types should keep the helper from accepting an owner for that operation.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts, src/types/mix.ts
- size: design
- cause: a subtype narrows a base method's accepted options
- confidence: sure

## SubjectFade permits a scheduled time or deadline that has no effect
- where: src/types/voice.ts:531 (SubjectFade)
- scenario: Build a scheduled fade as const timing = { at: 500, over: 100 } and call handle.fade({ ...timing, subject: 'lead' }) at time 100. The spread fields survive the TypeScript check because SubjectFade does not forbid at. fadeVoice chooses its subject branch and fades immediately, discarding at. A rest deadline can be carried into the same branch the same way. The type should reject the unsupported combinations.
- evidence: read
- severity: medium
- fix: src/types/voice.ts
- size: design
- cause: missing mutually exclusive fields on the subject variant
- confidence: sure

## A subject fade is discarded during a running whole-voice fade
- where: src/types/voice.ts:598 (Handle.fade)
- scenario: Start a 500 ms whole-voice fade on a live voice reaching lead and bass. At the next frame call handle.fade({ subject: 'lead', over: 0 }). The API promises subject fades can still start during the whole fade, but fadeVoice skips fadeSubject when the state is fading. Lead continues contributing along the whole-voice ramp and also survives if rise reverses that ramp.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: line
- cause: state guard suppresses valid subject fades
- confidence: sure

## A motion handle can report landed before visiting its named subjects
- where: src/types/voice.ts:649 (Handle.landed)
- scenario: With lanes disabled, sync at 0 and cue a fresh spring from 0 to 1 with subjects: ['lead'], then sync at 16. Read landed before probing lead. The voice is live but its met set and the patch's run table are empty, so motionLanded returns true. Probing lead then starts showing a spring still in flight and landed becomes false without a retarget. Code waiting for a named spring to finish can advance too early.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/rests.ts, src/values/motion/landing.ts
- size: function
- cause: landing checks only subjects with observed motion state
- confidence: sure

## A backdated fade on a live voice can start later than its declared time
- where: src/types/voice.ts:500 (VoiceFade)
- scenario: Start a long voice at mix time 100. At 125 call fade({ at: 50, over: 100 }). The declared contract puts the ramp 75 ms in, but fadeAt clamps it to the voice's start and the ramp is only 25 ms in. A caller scheduling a handoff against that contract sees a different overlap. The public documentation should describe the clamp if it is intentional.
- evidence: read
- severity: low
- fix: src/types/voice.ts
- size: line
- cause: the public fade-time contract omits the live-voice start clamp
- confidence: sure

## A nested span's budget priority also changes its priority in the parent fit
- where: src/types/voice.ts:422 (SpanSpec.priority)
- scenario: Set a nested span's priority to strong to state its documented budget default explicitly. Its own budget behaves the same, but the parent fit sees a strong child where omitting priority would give it a weak one. There is no way to set a child priority independently of the span's own budget priority. At minimum the contract should say that the option has both effects and that the defaults differ.
- evidence: read
- severity: low
- fix: src/types/voice.ts
- size: line
- cause: one field serves the budget claim and the child claim
- confidence: sure

## Files read

src/types/history.ts
src/types/voice.ts

<!-- done: 7 findings, files read: 2 -->
