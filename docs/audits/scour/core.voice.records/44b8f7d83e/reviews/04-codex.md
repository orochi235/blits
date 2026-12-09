## A failed incremental relink can drop unchanged voices from the subject
- where: src/engine/voice/records/relink.ts:77 (Steps.patch)
- scenario: With lanes disabled, probe a subject reached by two general voices, fade the first with over: 0, and sync to prune it without probing the subject. Then cue a general voice whose target throws on the next probe and succeeds on retry. The removal clears the old head's next pointer before the new target runs. When it throws, the mix still indexes the detached old head. The retry removes that head again from the truncated chain and installs the new voice without the unchanged second voice, which should still contribute.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/chain.ts
- size: function
- cause: in-place removal before fallible relink work
- confidence: sure

## A nested rest check can overwrite another subject's frame gap
- where: src/engine/voice/records/everyone.ts:139 (open)
- scenario: Use the general fold in a lanes-enabled mix with a sharing function patch. Probe A at 70 ms and B at 90 ms. At 100 ms A's patch saves its dt, calls atRest(B) once, and returns the saved dt. The nested fold opens the same record and replaces stepped with B's 90 ms timestamp. The outer fold then saves that timestamp under A. Calling touch(A) and probing A again at 100 ms gives dt = 10 ms instead of preserving A's 30 ms gap.
- evidence: read
- severity: medium
- fix: src/engine/fold/fold.ts, src/engine/fold/roles/roles.ts
- size: design
- cause: nested folds mutate the same open shared record
- confidence: sure

## A history-store failure discards motion meeting entries before they are saved
- where: src/engine/voice/records/held.ts:187 (metLeft)
- scenario: Keep a staggered motion voice under paged history, accumulate 64 meeting removals, and advance until those removals are older than memory. When the next removal calls the synchronous store and the store throws, the expired entries have already been compacted out. A store that works on retry never receives those entries, so a deep seek loses the information needed to restore pending meetings.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/rests.ts, src/engine/voice/drop.ts
- size: function
- cause: history entries discarded before storage succeeds
- confidence: sure

## Expired motion meeting logs keep dropped subjects alive on long-running voices
- where: src/engine/voice/records/held.ts:166 (metLeft)
- scenario: In a short-history mix, probe a large batch of object subjects while a persistent motion voice's stagger is still pending, then drop them in a single frame and discard the host references. The removal log retains the subjects after their frames expire. Advancing the mix and probing other subjects does not prune this log unless the same voice accumulates enough more meeting removals to hit the next power of two.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: design
- cause: expiration depends on more removals reaching a size threshold
- confidence: sure

## Paging a voice forgets the subjects its target rejected
- where: src/engine/voice/records/held.ts:104 (held)
- scenario: Probe a subject whose target returns false on a revivable voice in a mix with a history store. Let the voice end and page out, prepare a time while it played, then seek there and probe the same subject. The live history path records the rejection and the frame it was made, but never adds its key to the voice's paging index, and packVoice filters out rejected records. The restored voice asks target again. If the predicate reads a set of eligible subjects that the host updated in the meantime, the replay can now show a contribution that the original frame excluded.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/revive.ts
- size: design
- cause: the paging index and serializer omit rejected sightings
- confidence: sure

## Files read

src/engine/voice/records/chain.ts
src/engine/voice/records/everyone.ts
src/engine/voice/records/held.ts
src/engine/voice/records/record.ts
src/engine/voice/records/relink.ts
src/engine/voice/records/unreached.ts

<!-- done: 5 findings, files read: 6 -->
