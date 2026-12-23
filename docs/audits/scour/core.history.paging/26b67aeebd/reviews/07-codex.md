## Host history drops changes to a buffer's resize capacity
- where: src/engine/history/host-equal.ts:33 (equal)
- scenario: A patch declares a host buffer in reads and uses its maxByteLength to choose an output. The host replaces a 16-byte resizable ArrayBuffer with another 16-byte buffer with the same bytes and a larger maximum, then syncs and probes. The live patch sees the new maximum, but the equality check suppresses the new host snapshot, so a historical read that reevaluates the patch still sees the old maximum.
- evidence: read
- severity: low
- fix: src/engine/history/host-equal.ts
- size: line
- cause: ArrayBuffer comparison omits resizable and maxByteLength
- confidence: sure

## Unchanged shared buffers make fixed-step history look uncertain
- where: src/engine/history/host-equal.ts:33 (equal)
- scenario: A fixed-step patch declares a read of an initialized, unchanged SharedArrayBuffer-backed parameter view. Host snapshots clone the view and its buffer wrapper, then equality descends to the two SharedArrayBuffer wrappers and rejects their nonplain prototype. A historical projection that steps from a snapshot reports the channel as stepped because it detects a host change even though the parameter remained constant.
- evidence: read
- severity: low
- fix: src/engine/history/host-equal.ts
- size: function
- cause: SharedArrayBuffer falls through to the unsupported prototype check
- confidence: sure

## Mark paging reports a history miss for an empty interval between archived marks
- where: src/engine/history/paging.ts:234 (pageTransport)
- scenario: Announce the same named mark at host times 10, 20, 30, and 40, then advance until all four announcements and their deciding frames are outside the memory window. The endpoints at 10 and 40 remain available and the removed marks at 20 and 30 form a gap covering every time between them. Querying marks from 24 to 26 without a prepared archive throws HistoryMiss, although the answer is the empty list and that query touches neither removed mark.
- evidence: read
- severity: low
- fix: src/engine/marks/listed.ts, src/engine/history/unpage.ts
- size: design
- cause: a single interval per origin covers holes between removed timestamps
- confidence: sure

## Files read

src/engine/history/host-equal.ts
src/engine/history/host-touches.ts
src/engine/history/page-records.ts
src/engine/history/paged-marks.ts
src/engine/history/paging.ts
src/engine/history/sent-pages.ts

<!-- done: 3 findings, files read: 6 -->
