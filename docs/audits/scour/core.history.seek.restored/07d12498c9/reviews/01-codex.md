## A live voice retains the first rewind's discarded subject records indefinitely
- where: src/engine/history/seek/restored.ts:133 (Restored.back)
- scenario: Drop many subjects from a long-lived voice, then seek to before those drops. The first seek attaches the entire batch of leaving records to the stamp held by `first`. Even after every subject is lazily restored, dropped again, and aged out of history, the voice still retains that batch, including object subjects, through `first.left`. Records outside retained history should become collectible once no subject needs the old leaving.
- evidence: read
- severity: medium
- size: design
- cause: a permanent seek stamp owns the full leaving batch
- confidence: sure

## Dropped value keys remain in restored voices indefinitely
- where: src/engine/history/seek/restored.ts:240 (Restored.delete)
- scenario: After a rewind, keep a general voice active while adding and dropping subjects with successive string IDs. Every drop stores the ID in `at` with the current stamp. Neither advancing past the history window nor subsequent seeks retire those stamps or keys, so memory grows with the total number of IDs dropped instead of the retained history and live subjects.
- evidence: read
- severity: medium
- size: design
- cause: unpruned strong-key tombstones
- confidence: sure

## Historical place lookups lose a dropped NaN subject
- where: src/engine/history/seek/places.ts:224 (Places.viewWith)
- scenario: Place the numeric subject NaN inside an around signal, drop it, and read a frame before the drop. Live storage accepts NaN and finds it as the same key, but the historical overlay's equality check misses the parked index and the weight reads zero.
- evidence: read
- severity: low
- size: line
- cause: historical overlay uses strict equality for a SameValueZero key
- confidence: sure

## A projected drop leaves NaN visible to place lookups
- where: src/engine/history/seek/places.ts:236 (Places.without)
- scenario: Place the numeric subject NaN and replay its drop in a projection. Looking up the subject in the projected places still gives its live index because the mask never matches NaN, although the drop should hide the index.
- evidence: read
- severity: low
- size: line
- cause: drop mask uses strict equality for a SameValueZero key
- confidence: sure

## A drop before the first sync blocks pruning of all later parked indices
- where: src/engine/history/seek/places.ts:179 (Places.prune)
- scenario: With a tape enabled, place and drop a subject before the first sync, then sync and keep placing and dropping subjects over a running session. The first parked entry has a NaN timestamp. The prune guard always returns at that entry, so even subsequent drops outside the history window keep their indices and subjects indefinitely.
- evidence: read
- severity: medium
- size: line
- cause: an untimed drop enters a time-ordered queue
- confidence: sure

## A second rewind at the same mix time moves an older lazy restoration forward in frame order
- where: src/engine/history/seek/restored.ts:143 (Restored.back)
- scenario: While paused, change a subject's recorded band state in a later frame, then seek by frame to an earlier one at the same mix time. Leave the subject unread, sync while paused, and seek back to the frame created by the first seek. Its frame number is higher than the discarded frame numbers. The root merge overwrites the first rewind's earlier frame with that new number, so the subject's first post-rewind probe can restore the discarded band state.
- evidence: read
- severity: medium
- size: function
- cause: root ordering ignores frame order at equal mix times
- confidence: sure

## A paging error corrupts the index of remaining leavings
- where: src/engine/history/seek/leavings.ts:39 (Leavings.expire)
- scenario: Age two subjects' leaving records out of memory and let the custom history store accept the first page but throw on the second. Expiration has already removed the first entry from `by` but has not committed the new `head`. The next expiration retries that first entry and dereferences a missing per-subject list, or shifts the wrong record if that subject has another leaving. It should retry from the first record that failed to page.
- evidence: read
- severity: medium
- size: function
- cause: the queue head is committed later than the per-subject removals
- confidence: sure

## Many replayed drops can overflow the stack when a projection reads a surviving subject
- where: src/engine/history/seek/places.ts:236 (Places.without)
- scenario: Record a bulk removal as thousands of individual drops, seek to before it, and project to after it. Each replayed drop wraps the previous place lookup in another closure. A later lookup for a surviving subject or an unplaced subject recurses through the entire batch and can throw a stack overflow instead of returning its index or absence.
- evidence: read
- severity: medium
- size: design
- cause: one nested lookup closure per projected drop
- confidence: sure

## Deleting a key at a later stop fabricates values for unread stops in between
- where: src/engine/history/seek/store.ts:189 (Along.delete)
- scenario: In a line of four copies, set a key in the first copy, leave the middle copies unread, then delete it in the fourth. A later read of either middle copy returns the first copy's raw value rather than running that stop's `make` to carry the record. The deletion advances the latest stop while retaining the original `since`, even though the intervening stops never took the value.
- evidence: read
- severity: medium
- size: function
- cause: deletion extends the shared value's run across unread stops
- confidence: sure

## Replotting live objects accumulates finalization registrations
- where: src/engine/history/seek/places.ts:69 (Places.set)
- scenario: Keep the same objects alive and call `plot` repeatedly as the subject list changes order. Every call discards the old token array without unregistering its tokens and creates another registration for each still-present object. The old registrations retain their held tokens until those objects are collected, so memory grows with the number of replots even if the list size stays constant.
- evidence: read
- severity: medium
- size: function
- cause: replacing the token array leaves its registrations active
- confidence: sure

## A fade after a frame's read is treated as already complete in that frame
- where: src/engine/history/seek/leavings.ts:60 (Leavings.at)
- scenario: Probe one subject in a frame to mark it read. In the same frame, immediately fade out a different, never-probed subject of a general voice and then drop it. Project that frame after advancing. The strict cut correctly places the drop after the read, but the synthetic unreached record is returned because the fade and cut have the same frame number. The fade reconstruction likewise restores the completed fade. The subject should still be eligible for that voice at the read point.
- evidence: read
- severity: medium
- fix: src/engine/subject/subject.ts, src/engine/voice/fade.ts, src/engine/history/tape/project.ts
- size: design
- cause: the completed fade has no before-read marker for strict cuts
- confidence: sure

## Files read

src/engine/history/seek/cut.ts
src/engine/history/seek/leavings.ts
src/engine/history/seek/places.ts
src/engine/history/seek/restored.ts
src/engine/history/seek/store.ts

<!-- done: 11 findings, files read: 5 -->
