## Paused send history retains frames the transport removes from the middle of a run
- where: src/engine/fold/step-sends.ts:122 (trimHeldFrames)
- scenario: Pause a history-enabled mix after probing a stateful sender, then repeatedly seek its voice, sync at the same later host timestamp, and probe again while the mix time stays fixed. Use alternating voice seeks that rebuild and send, as in the paused sender test in test/engine/history/unpage-voice.test.ts. The transport's Frames.push keeps the earlier host timestamp and the newest 32 frames at the repeated timestamp, cutting older frames of that timestamp from the middle. The earliest retained frame never changes, so the send log skips trimming and grows one entry or more per iteration. With a store, those counts also stay in memory instead of paging when their frames expire.
- evidence: read
- severity: medium
- fix: src/engine/history/frames.ts
- size: design
- cause: earliest retained sequence used as the only indicator of paused frame eviction
- confidence: sure

## Files read

src/engine/fold/step-sends.ts

<!-- done: 1 findings, files read: 1 -->
