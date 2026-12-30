## Unprobed subject fades leave unbounded history during a pause
- where: src/engine/history/leave-expiry.ts:56 (watchLeavings)
- scenario: Pause a mix with history at rate zero, then keep syncing and fade out and drop distinct subjects before the voice ever probes them. The fade gives each subject a leaving, but its held record is absent or has no meeting sequence. The expiry sweep passes the retained frames to Leavings, whose hole check skips precisely those entries. The time boundary never crosses the paused run, so the leaving entries and their subjects keep accumulating after their numbered frames age out.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/leavings.ts
- size: design
- cause: paused frame expiry requires a reaching record with a meeting sequence
- confidence: sure

## An archive callback can re-enter the same restore through a historical projection
- where: src/engine/history/unpage.ts:26 (restore)
- scenario: A revive or unpack callback uses a prepared historical projection on a second mix sharing the transport to read context for its archived state. Both mix times are outside memory and covered by the same preparation. The outer restore leaves the preparation visible and does not move the floor until the callbacks finish. The projection enters restore again with the same rows and calls the same callback, repeating to stack overflow. The read-depth guard blocks writes but leaves project available.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: design
- cause: archive installation has no reentrancy guard on past reads
- confidence: sure

## A lazy subject restore can throw after archive installation has started
- where: src/engine/history/unpage-voice.ts:330 (lives)
- scenario: Run a stateful patch with paged snapshots, seek back within memory without probing its subject, then prepare and seek to an older archived frame. When an archived row is matched to that subject, the live lookup runs the first seek's deferred restoration and can call the patch's clone hook. If that hook throws once, the second seek throws after the transport's frames, paces and marks and any staged revived voices have already been installed. The failed seek leaves those changes in live memory with the old retention floor and preparation still in place.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts, src/engine/history/seek/restored.ts
- size: design
- cause: install phase performs a callback-capable lazy lookup
- confidence: sure

## Files read

src/engine/history/leave-expiry.ts
src/engine/history/pack.ts
src/engine/history/unpage-voice.ts
src/engine/history/unpage.ts

<!-- done: 3 findings, files read: 4 -->
