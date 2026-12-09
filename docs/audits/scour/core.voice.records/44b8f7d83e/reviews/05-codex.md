## Retrying a failed incremental relink can permanently omit surviving voices
- where: src/engine/voice/records/relink.ts:76 (Steps.patch)
- scenario: With lanes disabled, probe a subject reached by general voices A and B, with A first. Let A finish and cue a general voice C whose target throws once for that subject. The next probe applies A's removal, clearing A.next, then throws in C's target before publishing a new head. Retrying starts from the stored head A again, but A no longer points to B. The successful retry stamps the resulting chain current without B, which should keep contributing.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/chain.ts
- size: function
- cause: incremental patch detaches the published head before a callback can fail
- confidence: sure

## A failed history page loses motion sightings needed for a later seek
- where: src/engine/voice/records/held.ts:187 (metLeft)
- scenario: In a long-lived staggered motion voice with a history store, probe enough waiting subjects to reach the log's compaction threshold. When the store's page method throws while writing expired met entries, the in-memory log has already discarded them. The current subject's departure is also missing from the log even though it was removed from met. Once the store recovers, a seek back can no longer restore those waiting subjects.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/rests.ts
- size: function
- cause: sighting removal and log compaction precede successful paging
- confidence: sure

## A nested first probe can allocate two lane numbers for the same subject
- where: src/engine/voice/records/chain.ts:33 (relink)
- scenario: With lanes enabled, a looping voice's target for a string subject makes one guarded nested probe of the same subject to inspect its pose. The outer relink allocates a lane number before calling target, but has not published a head. The nested probe therefore allocates another number. The outer relink overwrites the nested head and increments chained again. Dropping the subject releases only the outer number, leaving the nested number alive. Repeating with new string subjects accumulates abandoned slots.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: subject registration is unpublished while user callbacks run
- confidence: sure

## A nested probe overwrites the outer subject's shared timing record
- where: src/engine/voice/records/everyone.ts:139 (open)
- scenario: Use a sharing callback patch that stays off the lanes, for example one writing a custom channel with a rest and no numeric lane representation. Sample A at time 10 and B at 15. At time 20, let A's patch make one guarded probe of B. Opening the shared record for B overwrites A's stepped value of 10 with B's 15. When A's fold shuts the record, it saves 15 under A. A touch and reread of A at time 20 then reports dt of 5 instead of 10. With private records the nested probe leaves A's timing intact.
- evidence: read
- severity: medium
- fix: src/engine/fold/fold.ts, src/engine/fold/roles/roles.ts, src/engine/lanes/meet.ts
- size: design
- cause: a nested read reuses a record still open for another subject
- confidence: sure

## Failed first sightings leave orphaned history keys after drop
- where: src/engine/voice/records/held.ts:115 (held)
- scenario: With a history store and a long-lived voice, probe a new string subject whose patch state initializer throws, then drop that subject to discard the failed item. The subject key is inserted before the initializer runs. Drop finds no voice record, so it skips unkey. Repeated failures for new subjects grow the voice's keyed set even though the host drops each subject.
- evidence: read
- severity: low
- fix:
- size: function
- cause: history key is registered before the voice record exists
- confidence: sure

## A long-lived voice retains keys for collected object subjects
- where: src/engine/voice/records/held.ts:115 (held)
- scenario: Give a mix a history store and a keyOf that returns each object's unique ID. Keep a general voice looping while the host replaces objects and lets the old objects be collected. The voice's subject store uses weak object keys, and the lane registry can release their numbers, but the voice's keyed set keeps every ID until the voice leaves or the host explicitly drops each object. The index grows with every object ever seen.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/engine/voice/gone/revive.ts
- size: design
- cause: the paging index holds keys independently of their weak subject entries
- confidence: sure

## Paging out a voice forgets its cached target rejections
- where: src/engine/voice/records/held.ts:104 (held)
- scenario: Cue a finite voice with a history descriptor and a target that filters subjects against an eligibility set. Probe an excluded subject during the voice, update the set to include it, then let the voice finish and page out. Prepare a seek to a frame after the original rejection while the voice was still playing. Revival has no record of that rejection because rejected records are never keyed and the voice packer only saves reaching records. The next probe reruns target and starts the voice on that subject. It should retain the original exclusion as a seek within memory would.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/revive.ts
- size: function
- cause: paging persists positive sightings alone
- confidence: sure

## Unsharing drops samples a lane made before a subject's chain met the voice
- where: src/engine/voice/records/held.ts:131 (held)
- scenario: Probe all subjects in a frame, then cue a short-lived sharing callback voice on a numeric lane. Probe A first on a subsequent frame where qualification gives the lane every numbered subject and its fill samples B. Before directly probing B, fade the voice off A. Unsharing replaces B's lane record, but B's chain has not sighted the voice, so the replacement ignores B's existing timing and delta stamps. B can run the callback again at the same mix time or get dt measured from the cue on its next sample, despite the lane already sampling B.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/everyone.ts, src/engine/lanes/qualify.ts
- size: function
- cause: stamp migration requires a chain sighting even for records sampled by a lane
- confidence: likely

## Files read

src/engine/voice/records/chain.ts
src/engine/voice/records/everyone.ts
src/engine/voice/records/held.ts
src/engine/voice/records/record.ts
src/engine/voice/records/relink.ts
src/engine/voice/records/unreached.ts

<!-- done: 8 findings, files read: 6 -->
