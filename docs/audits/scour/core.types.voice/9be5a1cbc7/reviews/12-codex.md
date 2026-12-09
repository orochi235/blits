## The documented store load can omit the numbered frame a reader needs
- where: src/types/history.ts:52 (HistoryStore.load)
- scenario: Pause the transport at 100 ms for several syncs, resume, and let those frames page out. A store implementing the minimum load rule returns the last frame at 100 and the frames after 100. After prepare(100), a numbered read for an earlier frame at 100 cannot find its exact sequence. A prior time preparation can also defeat a later numbered preparation at that time when the wider load is discarded in favor of the cached batch.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts
- size: design
- cause: time baseline and cache coverage do not account for frame identity
- confidence: sure

## Subject fades accept a scheduled start and silently start immediately
- where: src/types/voice.ts:531 (SubjectFade)
- scenario: Pass a typed options variable with `subject: card`, `at: 500`, and `over: 100` to a regular handle's fade while the mix is at 100. It satisfies SubjectFade structurally, and fadeVoice passes only subject and over to fadeSubject, so the fade begins at 100. The subject form should reject the scheduling fields it cannot honor.
- evidence: read
- severity: medium
- size: design
- cause: subject-fade variant lacks exclusions for at and deadline
- confidence: sure

## A cue can specify two starts and silently discard the explicit timestamp
- where: src/types/voice.ts:275 (VoiceSpec.anchor)
- scenario: Cue a voice with `start: 300` and `anchor: { start: 600 }`. VoiceSpec permits both, and cue discards the timestamp in favor of 600. A start-setting anchor and a standalone start should be mutually exclusive, while a standalone start with an out-only anchor should remain valid. OwnerSpec has the same ambiguity.
- evidence: read
- severity: low
- size: design
- cause: independent properties encode alternative start sources
- confidence: sure

## Subject fades are dropped during an active whole-voice fade
- where: src/types/voice.ts:598 (Handle.fade)
- scenario: Start a 100 ms whole-voice fade, then immediately call `fade({ subject: card, over: 0 })`. At 50 ms the card still receives half weight, although the public contract says a subject fade can start during a whole-voice fade. The existing fade test explicitly expects this no-op, so the public documentation should describe it.
- evidence: read
- severity: medium
- size: line
- cause: documentation contradicts the guarded subject-fade path
- confidence: sure

## A projected frame can call the finder once per subject
- where: src/types/voice.ts:77 (Finder)
- scenario: Use a finder that scans a placed list to populate out, then probe several placed subjects in a read-ahead projection of one frame, with no saved input readings. The projection branch of inBound allocates an output buffer and calls the finder again for every subject it checks. A single frame that should take one full scan can take as many scans as subjects probed.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/bound.ts
- size: function
- cause: projections bypass the frame-scoped finder cache
- confidence: sure

## Instant spill documentation promises to skip nested children that stay in the layout
- where: src/types/voice.ts:436 (SpanSpec.spill)
- scenario: Give a default strong span a 500 ms budget, nest a default-priority 600 ms span in it, and cue a 100 ms required sibling. The documented instant policy jumps every weaker child, but the nested span remains and the sibling starts at 600 ms. The span test explicitly expects this 200 ms overrun. The spill contract should state that nested owners are exempt.
- evidence: read
- severity: low
- size: line
- cause: spill documentation omits the nested-owner exception
- confidence: sure

<!-- A broad search surfaced snippets from older audits. Findings were checked against the frozen source and targeted tests. -->

## Files read

src/types/history.ts
src/types/voice.ts

<!-- done: 6 findings, files read: 2 -->
