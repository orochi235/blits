## A host touch can carry a voice ID even though the paging contract says it cannot
- where: src/types/history.ts:113 (Paged.voice)
- scenario: A host records per-subject field changes using touch and advances until those changes page out. Subject host-touch records use the host stream with a reserved voice value, while ordinary host-field records omit voice. A store following the field documentation can strip voice from host records, causing restore to treat a subject touch as ordinary host state and skip restoreHostTouch.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: stream documentation omits the host-touch discriminator
- confidence: sure

## Arc and kind parts accept a patch whose subject type disagrees with their restriction
- where: src/types/voice.ts:347 (Limited)
- scenario: In the Animal/Dog setup from test/strict-types.test.ts, put the dog-only barks patch in an arc part with subjects: [cat], or return that spec from a kind. Limited accepts the unrelated subject list through Patch's bivariant methods. The same pair is rejected at mix.cue. The arc or kind can probe the cat with the dog patch, which reads a missing bark value. The restriction and patch should be checked against the same subject type.
- evidence: read
- severity: medium
- fix: src/types/arc.ts, src/types/show.ts, src/types/mix.ts
- size: design
- cause: limited alternatives erase the relationship between a patch and its eligible subjects
- confidence: sure

## The voice start documentation omits the owner's clock
- where: src/types/voice.ts:123 (VoiceSpec.start)
- scenario: Cue an owner at host time 1000 and give its child start: 1100 expecting the child to begin 100 ms later, following the start field's host-time instructions. The child is scheduled at owner time 1100 and begins at host time 2100 at rate 1. The owner field describes this distinction, but the start field gives an unconditional host-time rule.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the start field describes only top-level cue timing
- confidence: sure

## Reverse playback resolves played at the earliest stagger
- where: src/types/voice.ts:760 (Handle.played)
- scenario: Cue a 200 ms keys patch backward over named subjects delayed by 0 and 50 ms. At voice time 50 the later-staggered subject reaches its first frame, but played still waits until voice time 0, when the earlier-staggered subject finishes. Voice.edge and the move loop use soonest when reversing. The promise documentation identifies the latest-staggered subject without limiting that rule to forward playback.
- evidence: read
- severity: low
- fix:
- size: line
- cause: forward completion rule documented for both directions
- confidence: sure

## Remapped function patches can receive elapsed outside their source pass
- where: src/types/voice.ts:173 (VoiceSpec.remap)
- scenario: Remap a 100 ms function patch to window: [50, 150] and sample it 75 ms into the remapped pass. The patch's phase is held at 1, but setting.elapsed is 125. A callback following the claim that the patch is read at a time held to one pass can index past a per-millisecond table. Patch.velocity already documents the distinction between the clamped phase and the unbounded source time.
- evidence: read
- severity: low
- fix:
- size: line
- cause: source time and source phase described as if both were clamped
- confidence: sure

## An after-frozen voice can leave its frozen state without a fade
- where: src/types/voice.ts:196 (VoiceSpec.freeze)
- scenario: Let a finite keys voice with freeze: 'after' finish, set its handle rate to -1, and sync into its pass. The voice returns to live and runs backward. Without a before freeze it leaves at the start. The freeze field says it stays frozen until a fade or anchored out and that every such voice must be faded.
- evidence: read
- severity: low
- fix:
- size: line
- cause: freeze documentation omits reopening the pass by changing the clock
- confidence: sure

## Files read

src/types/history.ts
src/types/voice.ts

<!-- done: 6 findings, files read: 2 -->
