## A shared transport forgets a sibling's early reads before that sibling first samples
- where: src/engine/mix/debug/early-reads.ts:32 (forgetEarly)
- scenario: Put two mixes on a transport. Probe a subject on the second mix before its first sync. During that sync, let the first mix sample normally and let the second mix's reduce callback throw once. The first mix's move clears both entries, so after the failed sync the second mix is still unsampled but its debugger entry no longer knows the subject. Its early reads should survive until that mix samples.
- evidence: read
- severity: low
- fix: src/engine/mix/move.ts
- size: line
- cause: transport-wide invalidation at a per-mix sampling transition
- confidence: sure

## A watcher can lose the next paused host frame when it syncs and reads inside its callback
- where: src/engine/mix/debug/tap.ts:288 (recordFrame)
- scenario: On a taped mix held at rate 0, probe after a host sync. From the watcher that receives that probe, call a later host sync and probe another subject. With no pending changes, the held transport reuses its history sequence during the nested sync. The delivery guard sees the old sequence still being delivered and discards the new probe, even though it follows a successful host sync with its own timestamp. A subsequent sync should deliver that nested frame, while a probe made directly by the watcher without syncing should still be suppressed.
- evidence: read
- severity: medium
- size: function
- cause: reentrant delivery keyed by history sequence rather than watch frame
- confidence: sure

## A dropped mix's reported reach can move backward with an empty transport
- where: src/engine/mix/debug/watch.ts:152 (register, reach getter)
- scenario: Sync a transport without history to 100 and drop its only mix. Set the now-empty transport's rate to -1 and sync until the transport is at 50. The dropped mix still stands at 100, but its debugger entry reports reach 50 because it takes the minimum of the two clocks. With no history its reach should stay at its own now, 100.
- evidence: read
- severity: low
- size: line
- cause: dropped reach derived from the live clock without history
- confidence: sure

## Seeking a hold to its current frame publishes and then expires that frame's reads
- where: src/engine/mix/debug/hold.ts:263 (Hold.seek)
- scenario: With a taped mix held on a synced frame, watch it and probe a subject that no voice names. Call `hold.seek({ frame: mix.seq })` twice. The numbered seek to the current frame returns without moving or ticking, but the first call delivers the pending record and both calls age the watch. The subject disappears from `subjects()` even though the mix stayed on the frame where it was read. A same-frame seek should preserve the pending record and recent reads until a new frame begins.
- evidence: read
- severity: low
- fix: src/engine/history/seek/entry.ts
- size: function
- cause: watch frame transitions run for a no-op numbered seek
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 4 findings, files read: 4 -->
