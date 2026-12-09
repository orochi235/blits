## A store following the load contract can discard the exact paused frame a caller requests
- where: src/types/history.ts:52 (HistoryStore.load)
- scenario: Pause at mix time 100, sync several times within the host-time retention window, then resume and let those frames page out. A store following the documented rule returns the latest `frame` record at or before 100 and all records after 100. After `prepare(100)`, `project({ frame: earlierSeq })` throws because `preparedFrame` searches for the exact earlier sequence, which the load contract let the store omit.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: design
- cause: time-only selection collapses frames distinguished by sequence
- confidence: sure

## A span's budget priority also controls its priority as a child
- where: src/types/voice.ts:420 (SpanSpec.priority)
- scenario: Give an outer span a custom fit that speeds up only weak children. Nest a span with a 200 ms budget, `faster: 2`, and `priority: 'required'` so its own fit can shed strong children when they exceed that budget. The outer fit sees the nested span as required too and passes it over. Callers cannot give the span a required internal budget and a weak claim on its parent's time.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: design
- cause: budget priority redeclares the inherited child priority
- confidence: sure

## The owner handle type accepts an ordinary voice handle
- where: src/types/voice.ts:461 (OwnerHandle)
- scenario: Cue a regular voice and pass the returned handle as `owner` in a second cue. The two handle interfaces differ only in a narrower method parameter, so TypeScript's bivariant method checking accepts the ordinary handle as an `OwnerHandle`. The second cue throws in `ownerOf`. Meanwhile, the actual owner returned by a child's `owner` getter is typed as a generic handle and appears to permit a subject fade, which also throws.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts, src/engine/mix/mixer.ts
- size: design
- cause: structural owner type lacks a discriminator
- confidence: sure

## Fade options allow a deadline on a timed fade and silently ignore it
- where: src/types/voice.ts:497 (VoiceFade.deadline)
- scenario: Change a fading voice from `fade({ at: 'rest', over: 500, deadline: 200 })` to a scheduled start by changing only `at` to a mix timestamp. The call still typechecks but `fadeVoice` forwards only `at` and `over` to `fadeAt`, so the deadline disappears. The options type should require `at: 'rest'` when a deadline is present.
- evidence: read
- severity: low
- size: design
- cause: deadline is independent of the fade mode
- confidence: sure

## The documented remainder gives the wrong position for a backward loop
- where: src/types/voice.ts:558 (Handle.elapsed)
- scenario: Cue a repeating 100 ms patch at rate -1 and sync 25 ms after it starts. The documented `elapsed % span` recipe, using the 100 ms pass length, gives -25 ms. The patch's phase is 0.75, so a playhead using the recipe points outside the pass instead of at 75 ms.
- evidence: read
- severity: low
- size: line
- cause: JavaScript remainder preserves the sign of negative elapsed time
- confidence: sure

## A second fade replaces a scheduled fade before it starts
- where: src/types/voice.ts:582 (Handle.fade)
- scenario: At mix time 100 call `fade({ at: 600, over: 100 })` and then `fade({ at: 900, over: 100 })` before 600. The handle contract says the second whole-voice fade leaves the existing fade in place. The voice is still live, so `fadeAt` assigns 900 over its prior `outAt`. The voice still contributes at 700 when the first fade should have removed it.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: the existing-fade guard checks state only
- confidence: sure

## Files read

src/types/history.ts
src/types/voice.ts

<!-- done: 6 findings, files read: 2 -->
