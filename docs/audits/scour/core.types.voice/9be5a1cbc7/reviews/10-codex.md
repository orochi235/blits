## A nested span cannot set its budget priority independently of its priority in the parent
- where: src/types/voice.ts:422 (SpanSpec.priority)
- scenario: A custom parent fit reads its children's priority to decide which one can play faster. Give a nested span a weak budget so it can overrun internally and make it required in the parent so the parent preserves its speed. Setting its priority to weak makes the parent see weak too. Setting it to required makes its own budget required. Fitting and the parent claim read the same property, even though they have different defaults.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: design
- cause: one priority field serves two independent fits
- confidence: sure

## The documented subject fade during a whole-voice fade is ignored
- where: src/types/voice.ts:599 (Handle.fade)
- scenario: Start a 500 ms whole-voice fade on a voice reaching two subjects, sync into the ramp, then call `fade({ subject: second, over: 0 })`. The second subject should leave immediately under the documented contract. `fadeVoice` skips `fadeSubject` once the voice state is `fading`, so the second subject keeps contributing through the whole-voice ramp.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: whole-voice fading state blocks per-subject dispatch
- confidence: sure

## An ordinary owner accepts a ballast hint that its parent span ignores
- where: src/types/voice.ts:33 (SpanHints.ballast)
- scenario: Put a plain owner made with `mix.owns({ owner: span, ballast: true })` in a short span and cue a longer voice under that owner. The hint documents that the child may jump to its end and singles out nested spans as unskippable. The parent clears the ballast hint and suppresses skips for every child with `holding`, including a plain owner, so callers cannot opt into shedding that owner.
- evidence: read
- severity: low
- fix: src/engine/time/spans.ts
- size: design
- cause: the flag applies to owner specs but the fit only honors it for patch voices
- confidence: sure

## Subject fade options structurally accept whole-voice timing controls
- where: src/types/voice.ts:531 (SubjectFade)
- scenario: A fade helper builds `const opts = { subject: row, at: 500, over: 100 }` and passes that variable to a row voice's `fade(opts)`. The subject variant accepts the variable and the runtime dispatches immediately by subject, ignoring 500. The type should reject the timing field on the subject variant, just as the whole-voice variants exclude a subject.
- evidence: read
- severity: low
- fix:
- size: design
- cause: the subject variant leaves incompatible fields structurally open
- confidence: sure

## A cue can typecheck with a patch that requires a narrower subject than the mix provides
- where: src/types/voice.ts:93 (VoiceSpec.patch)
- scenario: In a mix of photo and text rows, build a patch for photo rows whose callback reads `row.image.width`, then cue the patch without a subject filter. A patch of the narrower photo type is assignable to the mix's patch type because the subject-consuming methods of `Patch` are bivariant. Probing a text row calls the callback with that row and throws. A cue that can reach all rows should require a callback that handles all rows.
- evidence: read
- severity: medium
- fix: src/types/patch.ts
- size: design
- cause: method bivariance erases the required subject narrowing
- confidence: sure

## The history store contract omits the transport scope of frame keys and cuts
- where: src/types/history.ts:48 (HistoryStore)
- scenario: Pass one history store instance to two independent named mixes to keep their recordings together. Each standalone mix creates its own transport, and both page clock records with an empty mix name and their own overlapping frame sequences. A store following the documented per-key deduplication overwrites one transport's frames with the other's. It also has no way to limit `cut(seq)` to whichever transport sought back. Even with distinct mix names, one store instance needs a separate namespace for each transport.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: transport-local sequence numbers exposed without documenting store ownership
- confidence: sure

## The history store type accepts asynchronous writes without a completion contract
- where: src/types/history.ts:50 (HistoryStore.page)
- scenario: Implement a persistent store with `async page(records)` and `async cut(seq)`, each opening a storage transaction after awaiting a database connection. Both methods satisfy the interface because TypeScript accepts promise-returning functions where the return is `void`. The transport removes paged data from memory as soon as the callback returns, so an immediate `prepare` can load before the write happens, and a rejected write is detached from the operation that discarded the in-memory copy.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: void permits asynchronous callbacks while the engine assumes synchronous completion
- confidence: sure

## A backdated fade is clamped to the voice's start despite its documented start time
- where: src/types/voice.ts:500 (VoiceFade.at)
- scenario: Cue a long voice starting at mix time 400, sync to 450, and call `fade({ at: 300, over: 200 })` to join an already running fade. The documented fade should be three quarters through at 450 and finish at 500. `fadeAt` clamps its start to 400 for the live voice, so it is one quarter through and finishes at 600 with a linear fade.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the docs omit the live voice start clamp
- confidence: sure

## Files read

src/types/history.ts
src/types/voice.ts

<!-- done: 8 findings, files read: 2 -->
