## A throw while removing a motion lane leaves the old qualification in use
- where: src/engine/lanes/qualify.ts:136 (requalify)
- scenario: Probe a wide tween with custom easing long enough for its lane to take a bare sample. Cue a stateful patch on the same channel so the tween must leave its lane. If the easing throws once when the handoff materializes the previous sample, the next probe should retry qualification. Instead the version has already been published and the touch queue cleared. The next probe can refill the old lane and omit the incoming patch from its channel.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: qualification published before fallible lane handoff
- confidence: sure

## Compacted retirements can leave reach marks for expired event voices
- where: src/engine/lanes/qualify.ts:426 (retouch)
- scenario: Keep a keys voice running and probe while a large batch of short patches declaring writes: [] is live. Let the events expire before the next probe, then cue another voice to trigger touch-queue compaction after the event retirements have accumulated. Compaction can discard the final retirement notifications without invalidating qualification because the events' offLane is 'none' and they have no tracked bound. The incremental pass then has no event in left and leaves the old reach marks intact. Wide events can keep blocking the lane-only read path after their last voice is gone. Named events can leave retired voices and their subjects in offNamed across repeated batches.
- evidence: read
- severity: medium
- fix: src/engine/lanes/lanes.ts
- size: line
- cause: output-free voices mark reach but compaction treats them as having no reach to remove
- confidence: sure

## Tracking a bounded off-lane read can keep an abandoned object subject alive
- where: src/engine/lanes/off.ts:136 (rebuildBounds)
- scenario: In a mix without history, use place and put for transient object subjects and probe them inside a looping bounded stateful patch. The patch's state callback returns an object containing its subject, and the voice gives each subject positive weight. Keep an independent numeric channel laned and let the host release old subjects as documented for place. The bound's read map strongly retains each record, whose state retains the subject. The slot therefore still resolves to the same record and the pruning loop keeps it, even after the bound moves away if the host never probes the abandoned subject again. Positions and records can accumulate instead of becoming collectible and reusable.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/bound.ts, src/engine/fold/contribution.ts, src/engine/voice/drop.ts, src/engine/voice/fade.ts
- size: design
- cause: the bound's strong record index defeats weak subject ownership
- confidence: sure

## Files read

src/engine/lanes/lanehost.ts
src/engine/lanes/off.ts
src/engine/lanes/qualify.ts

<!-- done: 3 findings, files read: 3 -->
