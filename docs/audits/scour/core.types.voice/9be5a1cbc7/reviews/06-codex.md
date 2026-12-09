## A store following the load contract loses earlier frames at the same paused time
- where: src/types/history.ts:50 (HistoryStore.load)
- scenario: Record two frames while rate is 0, then resume and let both frames page out. A store implementing the documented latest-at-or-before rule returns only the second frame when prepared at their shared mix time. Seeking to the first frame by its sequence then throws in preparedFrame, even though the store still holds it. The loading contract must preserve the frames and associated state needed to select an earlier sequence at the same time.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: time-only predecessor rule for frame-addressable history
- confidence: sure

## Whole-voice fade options accept fields that the selected mode ignores
- where: src/types/voice.ts:497 (VoiceFade)
- scenario: A caller supplies fade({ over: 400, at: now + 100, deadline: 200 }). It typechecks, but fadeVoice forwards only at and over to fadeAt. Omitting at also typechecks, and move only consults deadline in its rest branch. Conversely, fade({ at: 'rest', over: 400, deadline: 200 }) accepts a ramp length, but the rest fade drops subjects at rest or at the deadline without that ramp. The public type should distinguish timed ramps from rest fades.
- evidence: read
- severity: low
- fix:
- size: design
- cause: both fade modes share the same optional fields
- confidence: sure

## A child exposes its owner with a fade signature the owner rejects
- where: src/types/voice.ts:542 (Handle.owner)
- scenario: Cue a voice under an owner and call child.owner?.fade({ at: 'rest' }). The getter's Handle type permits it, but the returned object is the owner and fadeVoice throws. The getter should expose an OwnerHandle with the owner's restricted fade options.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts
- size: line
- cause: owner getter declares the general voice handle
- confidence: sure

## The descriptor documentation promises paging for voices that must stay resident
- where: src/types/voice.ts:95 (VoiceSpec.as)
- scenario: Give a child voice under an owner a cloneable descriptor and a matching history reviver, then let it leave and pass outside the in-memory window. pageVoice declines it because pageable requires owner === null. A host that adds descriptors to bound memory for repeated owned cues still retains their voice records. The field documentation should state the eligibility restrictions.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: paging eligibility is omitted from the descriptor contract
- confidence: sure

## The documented store key collapses two transport clock records from one rebase
- where: src/types/history.ts:47 (HistoryStore.page)
- scenario: Rebase a transport with a tape and store, then sync and play beyond the memory window. Pace.hold logs the start of the hold and the resumed clock with the same sequence. When the two clocks page out, both records have the same mix, stream, voice, subject, sequence and mix time. The documented per-key-and-sequence deduplication, also used by test/store.ts, overwrites the first clock. Pace.unshed needs both host-time anchors to reconstruct the held interval and its running clock.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, test/store.ts
- size: design
- cause: the paging identity lacks a discriminator for same-frame clocks
- confidence: sure

## A nested span's omitted priority has different defaults in the two fits
- where: src/types/voice.ts:420 (SpanSpec.priority)
- scenario: Queue a nested span without a priority and then a strong sibling in a strong parent whose budget cannot fit them. The nested span's own fit treats it as strong, but the parent's fit falls back to weak and assigns it zero length through instant spill. The sibling can then start alongside the nested span, which still plays because the runtime never skips owners. Explicit priority: 'strong' makes the parent count its length, as the documented default should.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: line
- cause: the parent applies the generic child default to nested spans
- confidence: sure

## An optional subject field can turn a whole-voice fade into a subject fade
- where: src/types/voice.ts:498 (VoiceFade.subject)
- scenario: A helper for a mix of string IDs constructs a whole-voice FadeOptions<string> with { subject: undefined, over: 200 }, for example after clearing its subject filter. The repository's TypeScript options accept this as VoiceFade, but fadeVoice sees the property and attempts to fade subject undefined. The string subjects continue playing. An unambiguous whole-voice representation must also preserve actual subject fades on mixes whose subject is undefined.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: design
- cause: the same property value represents a missing selector and the unit subject
- confidence: sure

## Files read

src/types/history.ts
src/types/voice.ts

<!-- done: 7 findings, files read: 2 -->
