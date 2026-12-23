## A replayed transport grid write changes earlier projection stages
- where: src/engine/history/tape/ahead.ts:193 (restage)
- scenario: Start with a transport grid and a step patch, record a grid change after the frame at a given mix time was probed, then seek back before that frame and project past it. Replay saves the pre-write frame as a stage before playing the late grid write at the same mix time. Both transports share one GridLine, so when the projection later warms that stage for a subject, its sampled getter uses the new grid. For example, a frame at 15 ms on a 10 ms grid originally samples at 10 ms, but a new grid with origin 15 makes the saved stage sample at 15 ms.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/ahead.ts
- size: line
- cause: mutable transport grid shared across stages
- confidence: sure

## Files read

src/engine/history/tape/ahead.ts
src/engine/history/tape/copy.ts
src/engine/history/tape/inspect-page.ts
src/engine/history/tape/placed.ts

<!-- done: 1 findings, files read: 4 -->
