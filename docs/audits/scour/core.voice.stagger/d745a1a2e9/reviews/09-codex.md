## A no-history trace keeps every unplayed string subject for the life of the voice
- where: src/engine/voice/stagger/delay.ts:107 (delayAhead)
- scenario: Repeatedly call trace(...).of(id, 'x') on a live unnamed staggered voice without history, using distinct string IDs that never get probed. The fallback keeps each ID and delay in the reservation Store's strong map with no expiry. Under history the same trace-only answers are eligible for pruning. The no-history cache needs a lifetime that can end even when no meeting follows.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/delay.ts
- size: design
- cause: trace reservations lose their lifetime metadata without history
- confidence: sure

## Retiring a shared patch also discards the last voice's readable motion
- where: src/engine/voice/stagger/strays.ts:67 (unplay)
- scenario: Without history, cue one tween patch in two named voices, one for A and one for B. Probe and retarget B, then finish A before finishing B. A's retirement registers the patch in straySubjects. B's retirement releases every run in the patch, including B's, so tween.read(B, explicitTime) returns undefined. Explicit-time reads are documented to remain available for a met subject that was never dropped.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts
- size: design
- cause: a patch-level stray flag triggers release of every subject
- confidence: sure

## An unprobed revival outlives both the voice and its history window
- where: src/engine/voice/stagger/staggers.ts:483 (prune)
- scenario: With finite history, cue an unnamed staggered motion voice, probe a subject, fade that subject out, and call motion.to to revive it. Retire the voice without probing the subject again, then advance past retirement plus history.ms. The revival's hold=true reservation remains in the journal's strong Map, and the mix's staggerJournals keeps that journal alive because its size never reaches zero. Repeating the sequence retains one journal and subject per retired voice even after neither the meeting nor the voice can be restored from memory.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/ledger.ts, src/engine/mix/move.ts
- size: design
- cause: durable reservations have no retirement cleanup
- confidence: sure

## Dropping a subject after its only motion voice retires leaves the old run readable
- where: src/engine/voice/stagger/strays.ts:69 (unplay)
- scenario: Without history, cue a tween for A, probe A, and fade out the voice. Then call mix.drop(A) while still holding the tween. Retirement removes the voice from the drop indexes and leaves no stray registration. The tween therefore continues to return A's run on an explicit-time read after the drop, although Moving.read promises undefined for a dropped subject.
- evidence: read
- severity: medium
- fix: src/engine/voice/drop.ts
- size: design
- cause: retirement loses the drop route for a retained run
- confidence: sure

## Files read

src/engine/voice/stagger/asked.ts
src/engine/voice/stagger/delay.ts
src/engine/voice/stagger/ledger.ts
src/engine/voice/stagger/staggers.ts
src/engine/voice/stagger/stray-subjects.ts
src/engine/voice/stagger/strays.ts
<!-- done: 4 findings, files read: 6 -->
