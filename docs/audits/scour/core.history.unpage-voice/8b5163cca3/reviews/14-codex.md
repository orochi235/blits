## Aged-out frames from the middle of a pause cannot be prepared or sought
- where: src/engine/history/unpage.ts:132 (preparedFrame), src/engine/history/unpage.ts:149 (reachable)
- scenario: Use a history store, sync through a pause at rate 0 for longer than the host-time retention window, and save a frame number from the portion of that pause that ages out. Resume and let the pause move out of memory. Preparing and seeking to that frame fails even though neighboring frames that aged out through the front can be prepared and sought. The middle splice in Frames.push never hands those frames to pageTransport. Once the requested number is older than the resident head, reachable also reports that it is reachable despite there being no frame row to restore.
- evidence: read
- severity: medium
- fix: src/engine/history/frames.ts, src/engine/history/paging.ts, src/engine/time/transport/transport.ts
- size: design
- cause: paused-run eviction bypasses frame paging
- confidence: sure

## A failed seek into the archive still installs the prepared history
- where: src/engine/history/unpage.ts:16 (cover), src/engine/history/unpage.ts:50 (coverFrame)
- scenario: Page out a described voice while retaining its handle, prepare a time when it was active, and make the store's cut throw once during seek. The seek throws and the clock stays where it was, but the preparation has already been consumed, the history floor moved back, and the handle rehomed onto the revived voice. A rejected rewind should leave the live archive state and the preparation available as they were before the attempt. The resident-frame rejection test never exercises these changes.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: design
- cause: archive restoration commits before the rewind's store cut
- confidence: sure

## A historical projection inside unpack recursively starts the same restore
- where: src/engine/history/unpage.ts:213 (unpage), src/engine/history/unpage-voice.ts:63 (stageMix)
- scenario: Put two named mixes on one transport with a store. During unpack of a paged state in mix A, ask mix B to project to the prepared historical time, for example to read the historical pose used to reconstruct A's state. The nested read goes through cover on the same transport, sees the same preparation and the unchanged floor, and invokes A's unpack again until the stack overflows. The restore should handle this nested read without repeatedly invoking the in-progress unpack.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: design
- cause: archive restoration has no reentrancy boundary for historical reads
- confidence: sure

## Files read
src/engine/history/leave-expiry.ts
src/engine/history/pack.ts
src/engine/history/unpage-voice.ts
src/engine/history/unpage.ts

<!-- done: 3 findings, files read: 4 -->
