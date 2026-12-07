## Host history silently omits declared fields inherited by its accumulator
- where: src/engine/history/history.ts:255 (recordHost)
- scenario: A patch declares `reads: ['constructor']` and its host supplies an own numeric `constructor` field. Live reads see that number, but `f in fields` is already true through Object.prototype, so past projection has no recorded value for the field and can read a later host value.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: prototype-aware membership check on a plain-object accumulator
- confidence: sure

## Recording a paused frame overwrites the input needed by earlier numbered frames
- where: src/engine/history/history.ts:276 (recordInput)
- scenario: A weight input reads 0.25 on one sync, then 0.75 on the next while rate is zero and both frames are still held. The second sample overwrites the first sample and its sequence because the mix timestamps match. A projection of the first frame cannot recover its 0.25 sample.
- evidence: read
- severity: medium
- fix: src/engine/fold/weigh.ts, src/engine/history/seek/seek.ts
- size: function
- cause: input history conflates equal mix times with the same frame
- confidence: sure

## Paging drops marks that win queries combining a name and tag
- where: src/engine/history/paging.ts:178 (endMarks)
- scenario: On one score, announce five marks in chronological order: `beat` tagged `a`, `other` tagged `b`, `beat` tagged `b`, `other` tagged `b`, and `beat` tagged `a`. Once all five page out, the only mark matching both `name: 'beat'` and `tag: 'b'` is discarded because it is interior in every group the code keeps. An anchor cued now with that query cannot resolve to the matching mark.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mark retention omits the name-and-tag query combination
- confidence: sure

## A pending prepare can miss records paged while its load is in flight
- where: src/engine/history/paging.ts:204 (prepare)
- scenario: While playback continues, call `prepare` for an old time against a store that snapshots its records when `load` starts and resolves later. A sync pages another frame or input before the load resolves. `page` has no new prepared buffer to append to, and `prepare` then publishes the stale snapshot. A restore can skip that frame or use stale inputs even though the host awaited preparation.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: page buffering begins only after the asynchronous load resolves
- confidence: sure

## An in-flight prepare can restore records from a discarded future
- where: src/engine/history/paging.ts:204 (prepare)
- scenario: Start a delayed store load for old history, then seek back within memory and make a host call that cuts the old future. The store and the presently installed prepared buffer are cut, but the unresolved load can still publish its snapshot from before the cut. An older seek can then import discarded frames or records.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: design
- cause: pending loads are outside history cut bookkeeping
- confidence: sure

## Paged frames at the memory boundary cannot be loaded by frame number
- where: src/engine/history/frames.ts:48 (Frames.shed)
- scenario: With a store, hold a mix at time 100 for a few syncs and then resume. When `now - history.ms` reaches exactly 100, shedding pages every frame at 100 except the last. The floor is set to 100, so `prepare(100)` returns without loading. An earlier numbered frame at 100 cannot be sought or projected despite being in the store. Even a previously loaded copy is skipped by the coverage check at the boundary.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/engine/history/unpage.ts
- size: design
- cause: shedding includes equal-time frames but preparation and coverage only look strictly below the floor
- confidence: sure

## Voice control history grows without bound while the mix is paused
- where: src/engine/history/history.ts:87 (noted)
- scenario: Keep a mix with finite history paused at rate zero and repeatedly update a held voice's handle weight on successive host syncs. Each write adds a controls entry, but the mix-time cutoff stays below every new entry. Even after their numbered frames expire, the entries accumulate for as long as the mix stays paused, with or without a store.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: control pruning uses only mix time
- confidence: sure

## Host history treats different Date values as unchanged
- where: src/engine/history/history.ts:50 (equal)
- scenario: A patch reads a host field containing a Date and uses its timestamp. Replace the Date between frames. Both cloned Dates have zero enumerable keys, so no new host history entry is recorded and projection at the later frame uses the first timestamp.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: equality only examines enumerable fields, including for structured-cloneable built-ins
- confidence: sure

## Historical motion sampling skips a due change before an existing stretch
- where: src/engine/history/then.ts:24 (sampleThen)
- scenario: Commit a stretch starting at voice time 100, then queue an explicitly backdated push at voice time 50. Advance the mix without probing that subject, then project a historical time beyond voice time 100 whose cut includes the push. The projection selects the 100 stretch and ignores the 50 push. Sampling the run with that push in effect must insert it at 50 and rebuild the stretch at 100 from the changed trajectory.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pending changes are only applied at or after the selected stretch
- confidence: sure

## Band history grows without bound across paused frames
- where: src/engine/history/history.ts:306 (recordBands)
- scenario: Pause a mix with history and probe a rest-less channel on successive host syncs as its live input weight alternates above and below the band thresholds. Each crossing appends a band mark at the same mix time. The time-based cutoff never removes the marks, even after their numbered frames expire.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: band pruning uses only mix time
- confidence: sure

## Files read

src/engine/history/frames.ts
src/engine/history/history.ts
src/engine/history/paging.ts
src/engine/history/sorted.ts
src/engine/history/then.ts

<!-- done: 10 findings, files read: 5 -->
