## A voice handle typechecks as an owner and then fails at cue time
- where: src/types/voice.ts:461 (OwnerHandle)
- scenario: Cue an ordinary voice and pass its returned handle as the owner of a second voice on the same mix. TypeScript accepts it because OwnerHandle only narrows a method whose wider signature Handle already supplies. ownerOf throws because the first handle belongs to an ordinary voice. The owner field should accept only handles returned for owners, spans, or arcs.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/engine/marks/arcs.ts
- size: design
- cause: structurally indistinguishable owner handle
- confidence: sure

## A whole-voice fade accepts a deadline without selecting rest
- where: src/types/voice.ts:497 (VoiceFade)
- scenario: Calling handle.fade({ at: mix.now + 500, deadline: 100 }) on a playing voice typechecks, but fadeVoice passes only the scheduled time and ramp to fadeAt, so the deadline is silently discarded. The type should permit a deadline only with at: 'rest'.
- evidence: read
- severity: low
- fix: src/engine/mix/mixer.ts
- size: design
- cause: deadline is independent of fade mode
- confidence: sure

## A time-based store load omits earlier frames at the requested paused time
- where: src/types/history.ts:50 (HistoryStore.load)
- scenario: Pause at 100 ms for several frames, then resume and let those frames page out. A store implementing the documented policy returns only the latest frame at or before 100 ms plus later records. After prepare(100), seek({ frame: earlierSeq }) for an earlier frame at that same time fails because coverFrame needs the exact frame, which the documented load omitted.
- evidence: read
- severity: medium
- fix: src/types/mix.ts, src/types/transport.ts
- size: design
- cause: time-only load rule for frame-indexed restores
- confidence: sure

## A nested span cannot set its budget priority independently of its child priority
- where: src/types/voice.ts:420 (SpanSpec.priority)
- scenario: Give a nested span a strong internal budget so it fits its own children, while wanting its parent to treat it as a weak child that can give up time. Setting priority to strong also makes the outer fit see a strong child. Leaving priority out gives the strong and weak defaults, but there is no way to express other independent combinations, such as a weak internal budget and a strong child claim. Fitting reads the same field for the inner budget and outer claim.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: design
- cause: one priority field for two fit scopes
- confidence: sure

## Descriptors do not let blend members or owned voices page out
- where: src/types/voice.ts:95 (VoiceSpec.as)
- scenario: Run a long session with a history store and cue successive finite voices under an owner, giving each an as descriptor and a working revive callback to bound in-memory history. After they leave and age past history.ms, pageable rejects them because they have an owner. The same exclusion applies to every blend member, even when its shared descriptor would describe its patch. Gone voices stay in memory despite following the field's paging instructions.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: paging documentation omits eligibility restrictions
- confidence: sure

## A child rate ramp lasts in owner-clock milliseconds
- where: src/types/voice.ts:564 (Handle.ramp)
- scenario: Put a long-running voice under an owner at rate 2 and call child.ramp(0, 400) while it is live. HandleHost.nowFor supplies the owner clock, and retime stores 400 unchanged. The child's rate reaches zero after 200 mix ms, while the declaration promises 400 mix ms. A paused owner can also stop the ramp from advancing at all.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: ramp documentation names the mix clock for an owner-clock duration
- confidence: sure

## An owner obtained from its child exposes fades that owners reject
- where: src/types/voice.ts:541 (Handle.owner)
- scenario: Call child.owner?.fade({ at: 'rest' }) on a voice under an owner. The getter returns the actual owner handle, but declares it as the general Handle, so the call typechecks. fadeVoice throws because an owner cannot fade at rest. The getter should retain the owner-specific fade restriction.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts
- size: line
- cause: owner getter erases its specialized handle type
- confidence: sure

## A past fade time before a live voice's start is clamped to its start
- where: src/types/voice.ts:490 (VoiceFade.at)
- scenario: Start a voice at mix time 100, sync to 150 and call fade({ at: 50, over: 200 }). The declaration says the fade began at 50 and is 100 ms in. fadeAt clamps a live voice's fade start to 100, so the envelope is only 50 ms in and it will leave at 300 instead of 250.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fade documentation omits the live voice start clamp
- confidence: sure

## Span order documentation omits rank reordering before children start
- where: src/types/voice.ts:421 (SpanSpec.order)
- scenario: Cue A with rank 10 and then B with rank 0 under a future-starting span using the default queue. Both are still pending. The order field says the children are laid out in cue order, but lineUp puts B before A by rank. Cue order is the tie-breaker for pending children, as SpanHints.rank documents.
- evidence: read
- severity: low
- fix:
- size: line
- cause: order documentation omits the pending rank sort
- confidence: sure

## Files read

src/types/history.ts
src/types/voice.ts

<!-- done: 9 findings, files read: 2 -->
