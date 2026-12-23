## Dropping an unwatched mix throws halfway through detachment
- where: src/engine/mix/debug/tap.ts:252 (retireTap)
- scenario: Drop a mix that has never had a watcher, or stop its last watcher before dropping it. The transport removes and detaches the mix, then retireTap throws reading seen from undefined and skips the remaining cleanup, including unwait. Dropping should complete with or without a watcher.
- evidence: read
- severity: high
- fix:
- size: line
- cause: optional chaining produces undefined, which passes the null-only check
- confidence: sure

## Reads made by a booker in the new frame age out one frame early
- where: src/engine/mix/debug/tap.ts:292 (recordFrame)
- scenario: On a watched mix, have a booker's take callback probe a subject when sync lands a booking. Transport.syncChecked calls the booker after moving to its new frame, but recordFrame stamps the subject with the previous watcher generation because fit ages reads only after syncChecked returns. Sync once more without a read. The subject is already absent from subjects(), although it was read in the immediately preceding frame and should still be listed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the watcher generation advances after new-frame callbacks run
- confidence: sure

## A watcher can reopen a frame another mix already delivered
- where: src/engine/mix/debug/tap.ts:82 (flushEach)
- scenario: Watch two mixes on one transport and probe both after sync(0). When the second mix's watcher runs during sync(16), have it probe the first mix. The first mix has already delivered sequence 1 and cleared its pending frame, yet the transport still stands at sequence 1 and its delivery guard has ended. The probe opens a second sequence-1 frame, which remains pending after sync(16) and can be published as an extra frame at sync(32). Delivery should close the old frame for both mixes across the whole handoff.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame closure covers only the active delivery for each mix
- confidence: sure

## A failed held sync spends elapsed time that the engine rolled back
- where: src/engine/mix/debug/hold.ts:228 (hold)
- scenario: Sync a mix with an active voice at 100, hold it at rate 1, and arrange for its reduced-motion callback to throw before the mix moves on sync(120), then clear the failure and retry at 125. Transport.cutShort restores its clock to 100, but the hold has already committed line and host at 120, so the retry advances from the old engine position using a virtual timestamp that still includes the failed call. If the host changes the hold rate before retrying, the failed 20 ms stays irrevocably counted at the old rate rather than applying the new rate to the gap since the last accepted sync.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: held host and virtual timestamps commit before the transport accepts the move
- confidence: likely

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 4 findings, files read: 4 -->
