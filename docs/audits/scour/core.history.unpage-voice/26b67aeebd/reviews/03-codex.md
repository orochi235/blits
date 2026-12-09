## Leavings accumulate for the entire duration of a stored pause
- where: src/engine/history/leave-expiry.ts:27 (watchLeavings)
- scenario: Keep a cue active, set the mix rate to 0, and continue syncing, probing and dropping subjects as they come and go. With a store, the watcher only pages leavings strictly before the mix-time reach, and the caller supplies no paused-frame cutoff. Each dropping retains its subject and record in memory even after frames from early in the pause have left memory. The list keeps growing until the mix clock advances.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: leavings use mix-time expiry only when stored
- confidence: sure

## Repaging can erase a different life’s sends from the same frame
- where: src/engine/history/leave-expiry.ts:42 (watchLeavings)
- scenario: Probe a stateful subject, drop it and probe it again in the same frame, with both lives emitting step events. Let the first leaving expire and page its sends. Keep the second life active until its sends for that frame have been paged or drop it in a later frame and let it expire. Each write uses the same store key for the sends even though the lives are distinct. The store's required upsert replaces the first life's sends, so a prepared read of the first life can replay events it already sent. The batch groups lives only when they page on the same call.
- evidence: read
- severity: medium
- fix: src/engine/fold/step-sends.ts, src/engine/history/page-records.ts, src/engine/history/unpage-voice.ts
- size: design
- cause: life identity is missing from the persistent send key
- confidence: likely

## A trimmed send log can be restored to an earlier life of the subject
- where: src/engine/history/unpage-voice.ts:234 (lives)
- scenario: Drop a subject and probe it again in the same frame, with the new life catching up from the cue start and sending events. Keep probing and sending until `logSend` pages that frame's counts. Its ordinary trim path supplies no life order, so restoration reads order zero and assigns the counts to the life that already left in that frame. The current life's restored send log then lacks counts for events it already emitted. This can happen even when the earlier life sent nothing in that frame.
- evidence: read
- severity: medium
- fix: src/engine/fold/step-sends.ts
- size: line
- cause: routine send paging drops the subject life order
- confidence: sure

## Restoring archived marks leaves a history miss for marks now in memory
- where: src/engine/history/unpage.ts:25 (restore)
- scenario: Announce the same mark at times 100, 200, and 300, then advance long enough for the middle announcement to leave memory. Use a store that returns all its rows, as the repository's memory store does. Prepare and project to an archived frame after 200. Unpaging puts the middle announcement back in memory and consumes the preparation, but the mark gap remains because the prepared time was after 200. Listing marks across 200 now throws HistoryMiss even though the announcement is already restored.
- evidence: read
- severity: medium
- fix: src/engine/marks/listed.ts, src/engine/history/paging.ts
- size: design
- cause: gap clearing uses preparation time instead of restored mark coverage
- confidence: sure

## A lazy subject restore can throw after archived frames have been installed
- where: src/engine/history/unpage-voice.ts:239 (lives)
- scenario: Read a stateful subject, drop it, and seek within memory to a frame before the drop without probing it again. Its record is now pending in the lazy seek store. Prepare an older time whose archive contains a snapshot for that subject, then seek or project there. Applying the archive calls `voice.subjects.get(subject)`, which materializes the pending leaving and calls the patch's clone callback. If that callback throws, archived frames and any earlier installation work are already live, while the preparation is still pending. A restore that fails in a patch callback should leave the pre-restore history intact for retry.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts, src/engine/history/seek/restored.ts
- size: design
- cause: installation calls a lazy accessor that executes a patch callback
- confidence: sure

## Files read

src/engine/history/leave-expiry.ts
src/engine/history/pack.ts
src/engine/history/unpage-voice.ts
src/engine/history/unpage.ts

<!-- done: 5 findings, files read: 4 -->
