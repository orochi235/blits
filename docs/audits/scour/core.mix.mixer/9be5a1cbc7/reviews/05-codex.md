## A touch wakes listeners before its tape entry exists
- where: src/engine/mix/mixer.ts:825 (Mixer.touch)
- scenario: On a synced mix with a tape, register an onWake listener that cues a voice when a host table changes. Call touch while the mix is unstirred. The listener's cue reaches the tape before touch, even though live execution invalidated the table reads first. A listener that seeks instead can move the clock before touch is stamped, recording it at the wrong position.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cache invalidation stirs synchronously before recording the call
- confidence: sure

## A later blend member can fail validation and leave earlier members playing
- where: src/engine/mix/mixer.ts:625 (Mixer.blend)
- scenario: Blend a position patch and an opacity-only patch with the shared spec `{ axes: { pos: [0, 1] } }` on a kit with a two-axis position vector. The documented axis weights are valid for the first patch. The preflight accepts both, then the second voice's constructor refuses the weight on a channel it does not write. The first member has already entered the mix and can be on the tape, even though blend threw without returning any handles.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/axes.ts, src/engine/voice/voice.ts
- size: function
- cause: preflight skips checks performed by the voice constructor
- confidence: sure

## Reading inert on a dropped mix can register input wakes again
- where: src/engine/mix/mixer.ts:777 (Mixer.inert)
- scenario: Keep a reference to a shared mix with a frozen voice weighted by a level signal. After sync, drop the mix and then read its inert property, as a host checking the stopped mix can do. The getter registers it on the level again after transport.drop removed the registration. Changing the level calls the dropped mix's onWake listeners and can wake the transport, although syncing it cannot advance that mix.
- evidence: read
- severity: low
- fix:
- size: line
- cause: inert subscribes to input changes without checking whether the mix is attached
- confidence: sure

## A subject-only touch makes historical reads use new host fields for untouched subjects
- where: src/engine/mix/touch.ts:13 (touch)
- scenario: With lanes off and history.inputs enabled, probe a and b at one frame with a patch that declares reads: ['x'] and returns host.x, initially 1. Change host.x to 2, touch(a), and probe both again. Live a returns 2 and live b still returns its cached 1. Advance the mix and project back to that frame. Refreshing a replaced the frame's single host snapshot, and the projection recomputes b with host.x of 2, so it cannot recover b's live result.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts, src/engine/history/tape/project.ts
- size: design
- cause: subject-scoped invalidation overwrites a frame-wide host snapshot
- confidence: sure

## Files read
src/engine/mix/mixer.ts
src/engine/mix/touch.ts

<!-- done: 4 findings, files read: 2 -->
