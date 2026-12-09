## A plain voice handle typechecks as an owner
- where: src/types/voice.ts:461 (OwnerHandle)
- scenario: Pass the result of `mix.cue({ patch })` as the `owner` of a second cue on the same mix. A regular `Handle` satisfies `OwnerHandle` because its fade method accepts all the narrower owner fade options. The cue typechecks but `ownerOf` throws because the first voice cannot hold children.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts, src/engine/mix/mixer.ts, src/engine/marks/arc-cue.ts
- size: design
- cause: structurally indistinguishable owner and voice handles
- confidence: sure

## A nested span cannot set its budget and child priorities independently
- where: src/types/voice.ts:420 (SpanSpec.priority)
- scenario: An outer span that must keep a nested span intact gives that child a strong priority, while the nested span should have a weak budget so its own voices can overrun. The same `priority` field feeds both `Fitting`'s budget claim and the parent's child claim in `fit`. Setting either priority also sets the other, although the constraints apply at different levels and even have different defaults.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: design
- cause: one inherited field represents two independent claims
- confidence: sure

## The store's minimum load contract loses addressable frames during a pause
- where: src/types/history.ts:50 (HistoryStore.load)
- scenario: Pause a recorded transport, sync several frames at the same mix time, resume, and let that time page out. A store that returns the latest frame at or before that time plus frames strictly after it follows the declared contract. After `prepare` at that time, a seek or projection by the sequence number of an earlier frame in the paused run fails in `preparedFrame`. A store that returns all the records can supply the frame.
- evidence: read
- severity: medium
- fix: src/types/transport.ts
- size: design
- cause: load contract has a time boundary while seeks can address individual frames
- confidence: sure

## A rest deadline typechecks on a fade that never waits for rest
- where: src/types/voice.ts:496 (VoiceFade.deadline)
- scenario: A host refactors `fade({ at: 'rest', deadline: 200 })` into `fade({ at: transport.now + 100, deadline: 200 })` by changing its scheduling choice. The call still typechecks, but `fadeVoice` forwards only the start and ramp to `fadeAt`, silently dropping the deadline. The numeric-start variant should reject a rest-only deadline.
- evidence: read
- severity: low
- size: design
- cause: deadline is independent of the fade mode in the type
- confidence: sure

## A voice descriptor does not make an owned voice eligible for paging
- where: src/types/voice.ts:95 (VoiceSpec.as)
- scenario: Give a finite child under `mix.owns` an `as` descriptor and configure a store and reviver. Let the owner and child finish and advance beyond the in-memory window. The descriptor docs promise that the store can page the departed voice out, but `pageable` rejects any voice with an owner. Blended voices have the same restriction.
- evidence: read
- severity: low
- size: line
- cause: descriptor documentation omits paging eligibility restrictions
- confidence: sure

## A pending handle can report NaN for its starting position after a mix seek
- where: src/types/voice.ts:557 (Handle.elapsed)
- scenario: Cue a voice with `seek: 25` on a recorded mix, then seek the mix back before that cue. The retained handle reports `state: 'pending'` but its `elapsed` is NaN instead of the documented pending starting position, 25. `park` restores the original controls, but the getter reads through the write guard `#cued`, which filters parked voices out.
- evidence: read
- severity: low
- size: line
- cause: the elapsed documentation omits the parked state
- confidence: sure

## Files read

src/types/history.ts
src/types/voice.ts

<!-- done: 6 findings, files read: 2 -->
