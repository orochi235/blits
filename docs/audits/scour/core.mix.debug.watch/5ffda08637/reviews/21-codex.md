## A sibling's first move erases early reads before this mix has sampled
- where: src/engine/mix/debug/early-reads.ts:32 (forgetEarly)
- scenario: On a shared transport, probe a subject on the second mix before the first sync. Let the first mix move and let the second mix's reduce callback throw on its first move. The first mix deletes both sets of early reads, so the second entry's knows returns false even though its initial move failed before it sampled. Its early reads should remain available until its own first sample.
- evidence: read
- severity: low
- fix: src/engine/mix/move.ts
- size: function
- cause: transport-wide deletion during a member's first move
- confidence: sure

## A paused host frame read reentrantly is suppressed as a duplicate
- where: src/engine/mix/debug/tap.ts:288 (recordFrame)
- scenario: With history and a paused hold, obtain a settled frame and probe A. In its watcher, run one nested host sync and then probe B. The idle held sync retains the history sequence but begins a new host frame. The probe of B is discarded because the old frame with that sequence is still being delivered. B should appear in the next delivery and in recent subjects.
- evidence: read
- severity: medium
- size: design
- cause: delivery deduplication uses history sequence as host frame identity
- confidence: sure

## A watched mix keeps collecting reads after its last frame has been delivered
- where: src/engine/mix/debug/tap.ts:284 (recordFrame)
- scenario: Watch a mix on a shared transport, then drop it and let the transport deliver its pending frame. Stop syncing when the transport has no work, and keep probing the dropped mix to draw its stopped pose. The probes create another pending frame and append a copied pose on every read. The dropped mix cannot advance its own sequence, so the buffer grows until the original transport syncs or the subscription stops. Retirement should let the last pending frame finish without accumulating subsequent stopped reads indefinitely.
- evidence: read
- severity: medium
- size: design
- cause: retirement clears subject sets while leaving the stopped read tap active
- confidence: sure

## A role probe does not make its subject known to the debugger
- where: src/engine/mix/debug/watch.ts:179 (knows)
- scenario: Probe an object before the first sync with a named role and a voice whose target is a predicate. The probe returns the requested role pose, but knows reports false because the role branch skips both subject linking and the early-read record, and the predicate voice has no explicit subject list. The entry promises to recognize a subject read through probe even without a watch subscription.
- evidence: read
- severity: low
- fix: src/engine/mix/probe.ts
- size: function
- cause: role branch returns before recording the read
- confidence: sure

## A hold seek can lose its validated frame while handing watchers the previous one
- where: src/engine/mix/debug/hold.ts:263 (seek)
- scenario: On a held taped mix, read a frame and seek to a kept numbered frame through the hold. Have the pending frame's watcher seek the hold further back, removing the original target frame. The outer call validates the target before notifying the watcher, then passes the now-obsolete number into seekUntold, where it throws or seeks a replacement frame if the number was reused. The original target should retain its meaning across the notification, as with a queued host frame seek.
- evidence: read
- severity: medium
- size: function
- cause: numbered seek target resolved again after a reentrant notification
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 5 findings, files read: 4 -->
