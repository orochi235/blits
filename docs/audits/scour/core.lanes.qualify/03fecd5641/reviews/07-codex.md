## A throwing motion easing can leave qualification marked current halfway through a rebuild
- where: src/engine/lanes/qualify.ts:84 (requalify)
- scenario: Probe a subject on an unnamed tween lane until its sample is bare. Cue a named stateful patch writing the same channel so qualification has to remove the tween lane. Have the tween's custom easing throw once when the lane materializes its previous sample during removal. A retry at the same mix time sees the current qualification version and an empty touch list, and fills the old lanes instead of requalifying. The stateful patch can still be skipped by the old whole-lane decision.
- evidence: read
- severity: medium
- fix: none
- size: function
- cause: qualification committed before callback-bearing lane removal
- confidence: sure

## A wide off-lane voice prevents pruning records for collected subjects
- where: src/engine/lanes/off.ts:117 (rebuildBounds)
- scenario: Keep a bounded off-lane voice and an unbounded off-lane voice on a mix, with another channel on lanes. Probe batches of temporary object subjects inside the bound and let the objects go without calling drop. The bounded voice records each weighted subject in its strong reads map. While the unbounded voice remains, rebuilding the marks skips the pass that removes records whose weak subject numbers have been collected, so the map can grow with every batch.
- evidence: read
- severity: medium
- fix: none
- size: function
- cause: global reach short-circuits record pruning
- confidence: sure

## A bounded voice can disappear on a second probe of a newly numbered subject
- where: src/engine/lanes/off.ts:56 (markSubject)
- scenario: Plot subjects A and B and warm an all-subject keys lane on x using A and other subjects. Keep a bounded stateful patch on y whose bound includes B. In one frame probe A first, so the bound is marked while B has no lane number. Probe B for the first time, which takes the general path and returns y. Call level.set on a signal used by another lane to force a refill at the same mix time, then probe B again. B can now read from the filled lanes, but its bit for the bounded y voice was never set and the cached bound marks still count as current. The second probe returns y's rest.
- evidence: read
- severity: medium
- fix: none
- size: line
- cause: numbering a subject leaves the frame's bound marks current
- confidence: sure

## A future cue can invoke its finder before it starts
- where: src/engine/lanes/off.ts:118 (rebuildBounds)
- scenario: With an unrelated keys lane running, cue a stateful patch on another channel for a future start, with a within finder and without a freeze before start. Probe a plotted subject before the cue starts. The finder runs even though the pending voice has no linked subject records. A finder that throws before the host has prepared its query data fails this unrelated probe, while the general path leaves the future cue alone.
- evidence: read
- severity: medium
- fix: none
- size: function
- cause: bound queries include voices that cannot be read
- confidence: sure

## Files read

src/engine/lanes/lanehost.ts
src/engine/lanes/off.ts
src/engine/lanes/qualify.ts

<!-- done: 4 findings, files read: 3 -->
