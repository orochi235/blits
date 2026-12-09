## Child handle reads the clock segment an owner has already rewound past
- where: src/engine/voice/handle.ts:184 (VoiceHandle.elapsed)
- scenario: Start an owner and a looping child at 0, set the child's rate to 2 at owner time 100, then seek the child to 500 at owner time 200. Call owner.seek(150) and read child.elapsed immediately. It returns 400 by extending the post-seek segment backward. It should return 200 on the segment that was active at owner time 150. The owner's seek returns before visitOne calls unfit, so waiting for another sync changes the answer. The rate getter and a new child clock write in that gap also use the old segment.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/time/span-clock.ts
- size: function
- cause: owned clock segments are restored during frame visits, after handle access
- confidence: sure

## A pending seek that keeps state still rebuilds it when the voice starts
- where: src/engine/voice/handle.ts:243 (VoiceHandle.seek)
- scenario: Cue a stateful patch with start 500 and freeze 'before'. Probe a subject at time 0 so the patch initializes its state. Call h.seek(150, { state: 'keep' }), sync to 500, and probe again. The seek returns 'held', but its pending path only saves the position and pendingSeek. At the scheduled start, begin increments rebuilds because anchorElapsed is nonzero, so the next probe runs patch.state again and discards the existing state. The forward seek should preserve the state already made for the subject.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts, src/engine/voice/records/held.ts
- size: design
- cause: pending seek stores the new position without carrying its state policy into begin
- confidence: sure

## Fade options accept scheduling fields that the selected fade silently ignores
- where: src/engine/voice/handle.ts:76 (fadeOptions)
- scenario: Pass a variable initialized as { subject: a, at: 250, over: 0 } to h.fade on a live voice at mix time 100. The variable structurally satisfies SubjectFade, and fadeOptions copies both fields. fadeVoice selects the subject branch and removes a immediately, ignoring at. The type should reject a mix-time start on a subject fade because that branch supports only a duration.
- evidence: read
- severity: low
- fix: src/types/voice.ts
- size: design
- cause: the subject fade variant does not exclude whole-voice scheduling fields
- confidence: sure

## Files read

src/engine/voice/handle.ts

<!-- done: 3 findings, files read: 1 -->
