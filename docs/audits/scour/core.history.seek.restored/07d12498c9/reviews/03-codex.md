## The first backward seek retains its discarded subject records for the life of the voice
- where: src/engine/history/seek/restored.ts:132 (Restored.back)
- scenario: Drop many subjects, seek back across the drops, then resume and revisit those subjects. Even after their pending restorations are consumed and the history window has moved on, the first stamp still owns the entire discarded Leavings batch, including the subject keys and their old records.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: permanently rooted stamp owns a whole batch of leavings
- confidence: sure

## Dropping distinct value-keyed subjects after a seek grows a permanent tombstone map
- where: src/engine/history/seek/restored.ts:237 (Restored.delete)
- scenario: After a backward seek, keep a long-lived voice running while meeting and dropping a stream of distinct string IDs. Every drop writes the ID to the strong side of `at`, and no history expiry removes those entries, so the host's cleanup call still leaves memory proportional to all IDs ever dropped.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: restoration tombstones have no expiry
- confidence: sure

## Historical spatial views fail to restore a dropped NaN subject
- where: src/engine/history/seek/places.ts:224 (Places.viewWith)
- scenario: Plot a subject keyed by NaN, drop it with tape enabled, and project a frame before its drop using an around signal. The live store accepts NaN keys, but the historical overlay never matches the parked NaN, so the signal reads zero even at that subject's former position.
- evidence: read
- severity: low
- fix:
- size: line
- cause: strict equality disagrees with store key equality
- confidence: sure

## Projected drops do not hide the position of a NaN subject
- where: src/engine/history/seek/places.ts:236 (Places.without)
- scenario: Replay a taped drop of a plotted NaN subject in a read-ahead copy. The copy masks its index with strict equality, so an around lookup of NaN still sees the underlying position after the drop.
- evidence: read
- severity: low
- fix:
- size: line
- cause: strict equality disagrees with store key equality
- confidence: sure

## A paging failure can make the next expiration throw on an already removed entry
- where: src/engine/history/seek/leavings.ts:39 (Leavings.expire)
- scenario: Two expired entries are ready to page out. The host's page store accepts the first and throws on the second. The first has already been removed from the per-subject index, but the head still points to it. Retrying starts with that entry again and can throw when it reads the length of the missing subject list.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: expiration advances its two indexes at different commit points
- confidence: sure

## Replotting live objects accumulates finalizer registrations
- where: src/engine/history/seek/places.ts:69 (Places.set)
- scenario: Keep the same object subjects alive and call plot repeatedly to replace or reorder their positions. Each call discards the old registration tokens and registers those objects again. The superseded registrations hold their tokens until the objects are collected, so memory grows with the number of replots even when the subject count stays constant.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: overwritten finalizer tokens are never unregistered
- confidence: sure

## A dropped spatial subject stays strongly held after its history expires
- where: src/engine/history/seek/places.ts:167 (Places.drop)
- scenario: Drop a batch of plotted objects with bounded taped history, release the host references, then keep syncing the mix past the history window without placing or dropping more subjects. The parked array still owns every dropped object because sync advances history without pruning that array.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: parked indices expire only during later placement or drop
- confidence: sure

## A later seek at the same mix time overwrites an earlier unread restoration boundary
- where: src/engine/history/seek/restored.ts:142 (Restored.back)
- scenario: While paused, keep several frames at the same mix time and change a subject's recorded bands between them. Seek to the earliest frame, leave the subject unread, produce newer frames at that same time, then seek back to one of the newer frames. Its cut is merged into the older root and replaces the older frame number, so the subject's eventual restore can recover a band change that the first seek cut away.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stamp roots order moments by time alone
- confidence: sure

## A throwing target callback can leave an unrestored record marked current
- where: src/engine/history/seek/restored.ts:200 (Restored.from)
- scenario: After a backward seek, a subject's first probe encounters an unreached record and the target callback throws while deciding whether to discard it. After the callback recovers, a retry takes the current-stamp shortcut and reuses the unreached record, skipping the decision to restore or meet the subject afresh.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: restoration stamps the record before the callback succeeds
- confidence: sure

## A later projected deletion can expose a value at a stop that already deleted it
- where: src/engine/history/seek/store.ts:208 (Along.behind)
- scenario: A staged read ahead carries a subject's record, then replays drops of that subject at two distinct stops. When it later evaluates the earlier drop stop, the shared line points to the later deletion and still carries the pre-drop value and its original start. The earlier stop returns that value through the run shortcut even though its own drop removed it.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the shared line forgets where deletion began
- confidence: sure

## Voice leavings outlive bounded history when no more subjects leave
- where: src/engine/history/seek/leavings.ts:15 (Leavings)
- scenario: Drop many objects from a long-lived voice with bounded history, then release the host references and keep syncing the voice with its remaining subjects. If there are no more leavings, the expired records stay in both the list and subject index because expiration is only invoked when another record is about to be added.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts, src/engine/time/transport/transport.ts
- size: design
- cause: retention is driven by departures instead of history advancement
- confidence: sure

## Unread discarded leavings stay indexed after later seeks and history expiry
- where: src/engine/history/seek/restored.ts:135 (Restored.back)
- scenario: After the first backward seek, repeatedly run and seek back across drops of distinct string IDs, then stop asking for those IDs. Each batch adds strong keys to `went`, and its stamps keep the batch's old records. Advancing the history window leaves those pending entries reachable even once the discarded records are older than any reachable seek.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: pending restoration batches have no history-window cleanup
- confidence: sure

## Files read

src/engine/history/seek/cut.ts
src/engine/history/seek/leavings.ts
src/engine/history/seek/places.ts
src/engine/history/seek/restored.ts
src/engine/history/seek/store.ts

<!-- done: 12 findings, files read: 5 -->
