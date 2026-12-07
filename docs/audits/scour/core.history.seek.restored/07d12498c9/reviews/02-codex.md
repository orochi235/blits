## Replotting accumulates finalizer registrations for live subjects
- where: src/engine/history/seek/places.ts:69 (Places.set)
- scenario: Keep the same object subjects alive and repeatedly call plot to replace or reorder the list. Each call throws away the old tokens and registers all the objects again. The registry retains the old registrations and their tokens until those objects die, so memory grows with the number of plots.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts
- size: function
- cause: reset discards unregister tokens
- confidence: sure

## Parked object subjects outlive the seek window when membership stops changing
- where: src/engine/history/seek/places.ts:167 (Places.drop)
- scenario: Drop a large batch of plotted object subjects with a finite history tape, discard the host references, and keep syncing beyond the history window without placing or dropping more subjects. The parked entries still strongly retain all the objects because only place and drop call prune. The history window should bound this retention.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: expiration driven only by membership changes
- confidence: sure

## Historical position views use inconsistent equality for NaN subjects
- where: src/engine/history/seek/places.ts:224 (Places.viewWith)
- scenario: Use NaN as a numeric subject ID, put it at the center of an around signal, then drop it with history and project a frame from before the drop. The parked index is skipped because NaN fails strict equality, so the lookup returns no position despite live Store lookups accepting the key. The same equality error in without at line 236 lets the NaN index through when a projection drop tries to hide it.
- evidence: read
- severity: low
- fix: src/engine/history/seek/places.ts
- size: line
- cause: parked lookup uses strict equality instead of SameValueZero
- confidence: sure

## A pre-sync drop blocks expiration of every later parked index
- where: src/engine/history/seek/places.ts:179 (Places.prune)
- scenario: With a history tape, place and drop a subject before the first sync, then sync and repeatedly place and drop subjects over several history windows. The first drop is parked at NaN. Its comparison with every later reach is false, so prune never frees that index or any behind it and the position storage grows indefinitely.
- evidence: read
- severity: medium
- fix: src/engine/voice/drop.ts
- size: line
- cause: a NaN drop time blocks the prefix scan
- confidence: sure

## Seeking between a drop and a later re-placement gives the subject its future index
- where: src/engine/history/seek/places.ts:195 (Places.back)
- scenario: Place a subject, drop it, sync to a frame in which it has no index, then place it again and give the new index a position. Seek to the intervening frame. The drop precedes the cut so back leaves the new index installed. The same gap appears in backTo because viewWith falls through to the live index for drops on or before the cut.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts, src/engine/mix/plot.ts
- size: design
- cause: only drop times are recorded
- confidence: sure

## Dropped value IDs accumulate in every restored voice
- where: src/engine/history/seek/restored.ts:240 (Restored.delete)
- scenario: Seek back once with a long-running general voice, then use and drop a stream of unique string IDs. Each drop removes the record but writes the ID into the strong stamp store. No history expiration clears these entries, and querying an absent ID writes another stamp.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/restored.ts
- size: design
- cause: deletion tombstones have no expiration
- confidence: sure

## The first seek keeps its whole batch of historical leavings for the voice's lifetime
- where: src/engine/history/seek/restored.ts:133 (Restored.back)
- scenario: Drop a large batch of object subjects from a persistent voice and make the first backward seek across those drops. Read the restored records, then drop the subjects again and advance well past the history window. Even after the new leavings expire and the host releases the objects, the store's permanent first stamp retains the entire original leaving batch, including subjects and old snapshots.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/restored.ts
- size: design
- cause: a permanent stamp owns the leaving batch
- confidence: sure

## A second seek at the same paused time can advance an unread record's cut
- where: src/engine/history/seek/restored.ts:143 (Restored.back)
- scenario: Pause the clock, record distinct frames at that mix time, and seek back to the first frame. Leave a voice record unread, replay ahead to later paused frames, and seek back to a frame between those. Joining roots by mix time merges the earlier frame into the newer cut even though the record has never been restored to the earlier frame. Sequence-sensitive state such as the record's send log can then preserve changes the first seek should have cut.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/restored.ts
- size: line
- cause: root ordering ignores frame sequence at equal times
- confidence: likely

## A later projection drop can make an earlier dropped record visible again
- where: src/engine/history/seek/store.ts:189 (Along.delete)
- scenario: Project across two taped drops of the same ID at different stops with a stateful general voice and an existing record. The first stop keeps the old value in a gone entry. The second stop moves that entry's deletion marker forward. A deferred read of the first stop goes through behind and returns the old record, which should be absent there.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/store.ts
- size: design
- cause: one deletion marker is overwritten by later deletions
- confidence: sure

## A paging failure can leave the leaving queue and its subject index out of sync
- where: src/engine/history/seek/leavings.ts:39 (Leavings.expire)
- scenario: With a custom HistoryStore, expire two subjects' old leavings in one drop. Let the first page write succeed and the second throw, for example after a temporary storage fault. The first subject has already been removed from the index, but the queue head never advances. On retry the first record is paged again and own.length throws because that subject's index entry is gone.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/leavings.ts
- size: function
- cause: queue cursor commits only after all callbacks return
- confidence: sure

## A read of a frame can see an unmet subject's fade that happened after the frame was read
- where: src/engine/history/seek/leavings.ts:60 (Leavings.at)
- scenario: Sync and probe one subject, immediately fade a different, never-probed subject out of a general voice, then drop it before the next sync. Project the original frame. The strict cut excludes the late leaving, but the leaving supplies a non-reaching record because its parting shares the cut's sequence. fadesAt also copies the parting. The projection can skip a subject the general voice would have reached at the original read.
- evidence: read
- severity: medium
- fix: src/engine/subject/subject.ts, src/engine/voice/fade.ts, src/engine/history/tape/project.ts
- size: design
- cause: parting history has no before-read marker
- confidence: likely

## Files read

src/engine/history/seek/cut.ts
src/engine/history/seek/leavings.ts
src/engine/history/seek/places.ts
src/engine/history/seek/restored.ts
src/engine/history/seek/store.ts

<!-- done: 11 findings, files read: 5 -->
