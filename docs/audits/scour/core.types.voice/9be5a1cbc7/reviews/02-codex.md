## Owner handles advertise fade options that always throw
- where: src/types/voice.ts:570 (Handle.fade)
- scenario: Call `mix.owns({}).fade({ at: 'rest' })` or fade a single subject through a span handle. The shared handle type accepts the call, and its documentation describes the options without restriction, but the engine throws for both on owners.
- evidence: read
- severity: medium
- fix: src/types/mix.ts, src/types/arc.ts
- size: design
- cause: shared fade signature omits the owner restriction
- confidence: sure

## A whole-voice fade can be accepted with an undefined subject and routed to the subject path
- where: src/types/voice.ts:483 (VoiceFade.subject)
- scenario: Under the repository’s TypeScript settings, `handle.fade({ subject: undefined, at: 500, over: 100 })` satisfies `VoiceFade`. The engine checks property presence and fades the undefined subject immediately, ignoring `at`, instead of scheduling a whole-voice fade at 500.
- evidence: read
- severity: low
- fix: src/engine/voice/fade.ts
- size: function
- cause: optional never permits explicit undefined while dispatch checks property presence
- confidence: sure

## Span options expose the remap field that span creation rejects
- where: src/types/voice.ts:410 (SpanSpec)
- scenario: Passing `{ duration: 100, remap: { window: [0, 200] } }` to `mix.span` type-checks through `OwnerSpec` inheritance and throws before creating a span. The span options should exclude this unsupported field.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: inherited owner remap exposed on spans
- confidence: sure

## The store load contract omits records required for frame seeks at a shared mix time
- where: src/types/history.ts:54 (HistoryStore.load)
- scenario: Pause at mix time 100, record several frames at 100, then resume until those frames page out. A store that follows the documented minimum returns only the latest frame at 100 and those after it. After `prepare(100)`, seeking to an earlier stored frame at 100 throws because frame lookup requires the exact sequence number. The contract needs to require the records needed to reconstruct those earlier frames too.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: time-only selection contract for frame-addressed restores
- confidence: sure

## The backward seek default uses remap length when the documentation says patch duration
- where: src/types/voice.ts:138 (VoiceSpec.seek)
- scenario: Cue a 1,000 ms patch at rate -1 with two passes and a 200 ms remap. With no explicit seek the handle starts at 400 ms, while the documented default gives 2,000 ms. The default needs to describe the duration of the voice's pass after remapping.
- evidence: read
- severity: low
- fix:
- size: line
- cause: backward seek documentation uses the source clock
- confidence: sure

## The name documentation says anchors ignore a field they use to place voices
- where: src/types/voice.ts:262 (VoiceSpec.name)
- scenario: Cue a voice named `lead` and anchor a second voice to its `end` using `of: 'lead'`. Renaming or omitting the first voice’s name changes whether the second starts, despite the documentation calling it a label blits never reads.
- evidence: read
- severity: low
- fix:
- size: line
- cause: placement identifier described as metadata
- confidence: sure

## An owner’s weightOf reports a current weight even before the subject has been probed
- where: src/types/voice.ts:585 (Handle.weightOf)
- scenario: Create and start an owner with constant weight 0.5, then call `owner.weightOf(subject)` before probing that subject. The owner path computes 0.5 from the current envelope and weight, while the common handle documentation promises 0 for an unprobed subject and describes the result as a last-probe reading.
- evidence: read
- severity: low
- fix:
- size: line
- cause: shared documentation omits the owner getter behavior
- confidence: sure

## Files read

src/types/history.ts
src/types/voice.ts

<!-- done: 7 findings, files read: 2 -->
