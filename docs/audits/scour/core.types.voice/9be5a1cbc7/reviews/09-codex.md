## A subject fade is silently dropped during a whole-voice fade
- where: src/types/voice.ts:598 (Handle.fade)
- scenario: Start a 500 ms whole-voice fade on a voice reaching two subjects, fade one subject with `fade({ subject, over: 0 })`, then call `rise()` before the whole fade completes. The subject still contributes after the second call and comes back with the rest of the voice. The contract says subject fades can start during the whole fade. The by-subject branch of `fadeVoice` skips the call while the voice is fading, and the fade test explicitly expects that behavior, so the public contract gives callers the wrong result to expect.
- evidence: read
- severity: medium
- fix: src/types/voice.ts
- size: line
- cause: subject fade gated on whole-voice state
- confidence: sure

## Subject fade options accept whole-voice timing controls that are ignored
- where: src/types/voice.ts:531 (SubjectFade)
- scenario: For a string subject, pass an options variable inferred from `{ subject: 'lead', at: 1000, over: 0 }` to `handle.fade`. It typechecks structurally as `SubjectFade<string>`. The runtime takes the subject out immediately and ignores the supplied time. The type should forbid `at` and `deadline` on subject fades, as the whole-voice variants already forbid incompatible fields.
- evidence: read
- severity: medium
- fix: src/types/voice.ts
- size: design
- cause: subject variant leaves incompatible fields unrestricted
- confidence: sure

## A nested span shares one priority between two independently documented decisions
- where: src/types/voice.ts:422 (SpanSpec.priority)
- scenario: Nest a span that needs a strong budget inside another span and want its own length to yield as a weak child. Omitting priority makes the inner budget strong and its claim on the outer budget weak, but writing `priority: 'strong'` explicitly also strengthens that claim. Conversely writing `priority: 'weak'` to express its child hint weakens its own budget. `Fitting` and the parent fit consume the same property, so callers cannot choose the two priorities independently.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: design
- cause: budget priority shadows the inherited child priority
- confidence: sure

## The store load contract omits the mix from its grouping key
- where: src/types/history.ts:52 (HistoryStore.load)
- scenario: Two named mixes on one transport step the same subject. They both page host snapshots, which have neither a voice nor a subject key. At a requested time after both mixes' last archived host writes, a store grouping by the documented stream, voice and subject returns only the newer snapshot. Unpaging routes it to its original mix, so the other mix lacks the host fields it needs for replay. The latest timestamp must be selected separately for each mix as well.
- evidence: read
- severity: medium
- fix: src/types/history.ts
- size: line
- cause: documented lookup key omits Paged.mix
- confidence: sure

## A timed fade backdated before a live voice's start gets a later end than documented
- where: src/types/voice.ts:500 (VoiceFade)
- scenario: Start a voice at mix time 100 and, at 150, call `fade({ at: 50, over: 200 })`. The contract puts the fade's end at 250. For a live voice, `fadeAt` replaces the requested start with the later of it and the voice start, so the voice instead fades from 100 to 300. A host synchronizing the end to a score time observes the mismatch.
- evidence: read
- severity: medium
- fix: src/types/voice.ts, src/engine/voice/fade.ts
- size: line
- cause: live-voice clamp missing from the scheduling contract
- confidence: sure

## A span's default spill can place a child before its documented earliest time
- where: src/types/voice.ts:37 (SpanHints.earliest)
- scenario: Cue a 100 ms child with `earliest: 800` into a default strong span with a 500 ms budget. The child is weak by default and the default fit cannot meet both its floor and the budget. The instant spill skips the child, and `fit` assigns the skip time zero when the floor lies beyond the budget. The child jumps to its end during the cue frame even though `earliest` promises the fit never places it sooner than 800.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: function
- cause: instant spill replaces an out-of-budget floor with zero
- confidence: sure

## Files read
src/types/history.ts
src/types/voice.ts

<!-- done: 6 findings, files read: 2 -->
