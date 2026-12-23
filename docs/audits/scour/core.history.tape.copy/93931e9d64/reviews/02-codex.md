## A replayed transport grid change re-rounds the stage before the change
- where: src/engine/history/tape/ahead.ts:192 (restage)
- scenario: On a transport with a 10 ms grid aligned at 0, run a stepping patch, sync at mix time 25, and probe before changing the transport grid with an origin of 25 in the same frame. Seek back before that frame and project past it. The replay keeps a stage for the probe before the late call, but both stages share the same transport GridLine. When the late call records its mark at 25, the earlier stage's deferred probe samples at 25 instead of the original grid's 20. The stepping patch carries that changed sample into the final pose.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: shared mutable grid history across replay stages
- confidence: sure

## Files read

src/engine/history/tape/ahead.ts
src/engine/history/tape/copy.ts
src/engine/history/tape/inspect-page.ts
src/engine/history/tape/placed.ts

<!-- done: 1 findings, files read: 4 -->
