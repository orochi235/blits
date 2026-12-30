## Isolating shared buffers splits aliases between distinct wrappers over the same memory
- where: src/engine/mix/debug/clone.ts:404 (isolateShared)
- scenario: Use the pair from test/values/motion/testing-deep.test.ts, where the second SharedArrayBuffer is structuredClone of the first and both wrappers expose the same bytes. Return views of both wrappers in the driver output, using the shared-output pattern in test/engine/mix/debug/drivercheck.test.ts. The snapshot allocates separate storage for each wrapper, so a write through one snapshot view is invisible through the other. Both views should still alias each other while isolated from the live output. The direct isolation path in copiedBuffer has the same problem.
- evidence: read
- severity: low
- size: design
- cause: wrapper identity is used as backing-memory identity
- confidence: sure

## A watcher-created frame on a sibling mix can be delivered before the outer move
- where: src/engine/mix/debug/frame.ts:63 (FrameDelivery.begins)
- scenario: Watch two mixes on one transport, sync at 0, and probe only the first mix. On the host's sync at 30, the first mix's watcher calls transport.sync(10), probes the second mix, then calls transport.sync(20). The second mix's frame at 10 is classified as host-created because its own delivery is idle. Its watcher runs inside the first mix's watcher when the nested sync at 20 flushes it. The documented delivery rule queues frames created by watchers until after the outer move.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/tap.ts
- size: design
- cause: watcher origin and delivery gating are scoped to one mix
- confidence: sure

## Files read

src/engine/mix/debug/clone.ts
src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/frame.ts
src/engine/mix/debug/watch.ts

<!-- done: 2 findings, files read: 4 -->
