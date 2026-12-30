## Trace rejects channels that alternate between numbers and labels
- where: src/types/trace.ts:86 (NumberChannel)
- scenario: Build a pose kit with `v?: number | string` and `v: last()`, as accepted in test/strict-types.test.ts. A host that uses numbers for readings and strings for status cannot call `trace.of(subject, 'v')`. The trace reader already returns the number when present and NaN otherwise, which is the documented representation for the intervals without a number.
- evidence: read
- severity: medium
- fix: test/strict-types.test.ts
- size: line
- cause: the type requires every non-null union member to be numeric
- confidence: sure

## Watched DataView snapshots are typed as possibly being typed arrays
- where: src/types/watch.ts:272 (Cloned)
- scenario: Watch a pose with a plain DataView channel, using a view over a byte buffer like the one in test/engine/mix/debug/clone.test.ts. The snapshot still contains a DataView, but TypeScript rejects `frame.probed[0]!.pose.view.getUint8(0)`. DataView's toStringTag type is string, so the Extract includes every listed typed array along with DataView.
- evidence: read
- severity: medium
- fix: test/engine/mix/debug/tap.test.ts
- size: line
- cause: DataView's broad tag matches every view
- confidence: sure

## Files read

src/types/history.ts
src/types/trace.ts
src/types/transport.ts
src/types/watch.ts
<!-- done: 2 findings, files read: 4 -->
