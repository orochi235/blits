## A frame exactly one epsilon earlier masks a frame at the requested time
- where: packages/rapier/src/frames.ts:71 (FrameLog.has)
- scenario: With stepMs 1000 (EPS 1), sync at mix times 1000 and 1001, then pause and sync again at 1001 after changing a drive. The log contains both times. has(1001, 1) stops at 1000 and returns false even though 1001 is logged. The paused sync overwrites the recorded inputs for 1001, which the caller explicitly meant to preserve.
- evidence: read
- severity: low
- fix:
- size: function
- cause: inclusive lower-bound search with a strict acceptance test
- confidence: sure

## Changing a held pose while paused changes the inherited velocity
- where: packages/rapier/src/holds.ts:125 (Authored.hold)
- scenario: A held body moves from x=0 to x=1 in 20 ms, then an authored pose edit changes it to x=4 during a paused sync at the same mix time. The new hold keeps before.x=0 and dt=20, so the next physics step places it at x=4 with velocity 200 units/s. If handed back to simulation before that step, the body flies off at quadruple its previous speed, although the zero-time hold is supposed to preserve its speed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: old velocity baseline paired with a new pose
- confidence: sure

## Abandoned authored cues stay in the per-frame scan indefinitely
- where: packages/rapier/src/holds.ts:89 (Authored.hold)
- scenario: Cue a short authored voice, seek back to a frame before its cue while the voice is still in memory, then make a new host call to branch away from that cue. The seek changes the handle's state to pending. The cue never runs on the new branch, but hold() treats every pending handle as playing and keeps it forever, even after the fork ages out of history. Repeating this in an editor adds permanently retained handles and per-frame work.
- evidence: read
- severity: medium
- fix: packages/rapier/src/physics.ts, src/engine/voice/handle.ts
- size: design
- cause: treating a rewound cue as a scheduled voice
- confidence: sure

## Sustained slow motion never establishes a held body's velocity
- where: packages/rapier/src/holds.ts:125 (Authored.hold)
- scenario: With the default physics step, start an authored hold from rest at rate 0.0005 and sync at 60 Hz. Every frame advances by about 0.0083 ms of mix time, under EPS. The first hold has dt=0, and each subsequent hold keeps that dt while resetting last.at, even after hundreds of frames have moved the body. On release Rapier gets zero velocity despite the pose having moved steadily in mix time.
- evidence: read
- severity: low
- fix:
- size: function
- cause: resetting the sample timestamp before small deltas accumulate
- confidence: sure

## Files read

packages/rapier/src/frames.ts
packages/rapier/src/holds.ts

<!-- done: 4 findings, files read: 2 -->
