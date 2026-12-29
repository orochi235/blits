## Frames that expire during a pause never reach the history store
- where: src/engine/history/frames.ts:54 (Frames.push)
- scenario: Configure a mix with a history store and a 40 ms window, pause it at rate 0, and keep syncing at successive host timestamps. Once 32 frames at the held mix time have aged out, the splice removes them before pageTransport can see them. After resuming and advancing past the pause, prepare and seek by one of those recorded frame numbers cannot recover it, even though the store can recover frames evicted by mix time. The host-age window can still bound memory while handing expired frames to the store, as docs/TODO.md specifies.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/engine/time/transport/transport.ts
- size: design
- cause: interior eviction bypasses frame paging
- confidence: sure

## Retrying a probe after snapshot paging fails skips the checkpoint
- where: src/engine/history/history.ts:574 (remember)
- scenario: With store-backed history, every: 0 and a stateful patch that returns a pose, let a new probe reach an old snapshot that needs paging. Have the store's page method fail once on that snapshot. The contribution has already cached the new pose and marked the subject as probed when remember throws, before it records the checkpoint. Retry the same probe after the store recovers. The cached contribution returns before remember, so the successful retry still leaves no checkpoint for that frame. The retry should finish recording the checkpoint without applying the patch's step a second time.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: snapshot write can fail after the probe cache is committed
- confidence: sure

## The patch clone hook cannot copy values saved by setting.keep
- where: src/engine/history/history.ts:308 (keepsOf)
- scenario: A patch keeps a class-based accumulator via setting.keep and also supplies a custom patch clone to preserve its class when copied, following the patch library guide's table for state and kept values. With history enabled, the live probe can call an accumulator method, but the snapshot copies the kept accumulator through structuredClone semantics and strips its methods. A later projection or seek that resumes the kept value can then throw when calling the method. The clone hook is only applied to the explicit patch state, so there is no corresponding hook for the kept accumulator.
- evidence: read
- severity: medium
- fix: site/src/pages/guides/patch-library.mdx
- size: design
- cause: kept values bypass the documented custom clone path
- confidence: sure

## Files read

src/engine/history/frames.ts
src/engine/history/history.ts
src/engine/history/sorted.ts

<!-- done: 3 findings, files read: 3 -->
