## A nested probe can change the weight used to fold the outer subject's patch
- where: src/engine/lanes/meet.ts:193 (foldNow)
- scenario: Keep two numbered subjects on a numeric base lane. Cue a targeted function patch with a stagger and a fade-in, so both subjects are playing at different positive fade weights when they first meet the new lane. Have the patch for A probe B, and have the patch for B return directly. The nested meet overwrites the shared Arg.WEIGHT before A's callback returns, so A's delta is folded at B's weight even though A's lane row stores A's weight. Each subject should fold at its own weight, as on the general path.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts
- size: function
- cause: a nested meet overwrites the active fold's scratch state
- confidence: sure

## A nested probe that grows the subject table loses the outer probe's weight stamp
- where: src/engine/lanes/lanes.ts:319 (prepare)
- scenario: Number 64 subjects, probe them in the preceding frame, then cue a targeted numeric function patch so its first calls run through foldNow. The first subject's callback probes a new, 65th subject. Numbering it replaces the per-subject array while the outer prepare still holds the old array. The outer probe returns the new voice's contribution but writes LANE_PROBE and LANE_FILL to the discarded array. The new voice's weightOf falls back to the record's old weight instead of reporting the weight just used.
- evidence: read
- severity: medium
- size: line
- cause: probe stamps use a captured array across a callback
- confidence: sure

## The lane rest check misses equivalent quaternion signs in a vector with an angle
- where: src/engine/lanes/lanes.ts:447 (rests)
- scenario: Use a channel made with vec([angle({ turn: 360 }), quat()]). Cue three keys voices that each contribute a 120-degree rotation around the same quaternion axis and zero to the angle, then keep multiple subjects on lanes. The composed quaternion is approximately [0, 0, 0, -1]. Calling atRest before probing in the next frame checks the quaternion axes component by component because the vector has an angle. It returns false even though both members are at rest. The general rest check uses member-aware comparison for this channel, as exercised in test/engine/fold/vec-members.test.ts.
- evidence: read
- severity: medium
- size: function
- cause: the angle fast path bypasses member-aware rest comparison
- confidence: sure

## An interrupted fill can erase the weight reported for an untouched lane
- where: src/engine/lanes/lanevoices.ts:52 (reported)
- scenario: Probe several subjects on an earlier numeric function lane and a later keys lane with a fade-in. After a successful probe where the keys weight changed, sync again and have the function patch throw during the fill. The fill increments the counter before calling the patch and stops before the keys lane can save its last probed weight. Catch the error and ask the keys handle for weightOf. It returns the older Row.PROBED value instead of Row.WEIGHT from the last successful probe. A retry also cannot save that weight because the previous fill stamp has already been skipped.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts, src/engine/lanes/lane.ts, src/engine/lanes/crowd/rows.ts
- size: design
- cause: weight reporting uses the global fill counter even for rows a fill never reached
- confidence: sure

## Touch compaction can leave retired bounded event voices in the lane search
- where: src/engine/lanes/lanes.ts:296 (compactTouches)
- scenario: Keep a numeric lane active and probe while a batch of 128 event patches with writes: [] and individual within finders is live. Sync past their ends without probing, so retirement and pruning queue 256 touches. Cue a new event patch before the next probe. Its touch crosses the compaction threshold after pruning and discards the retired entries, whose offLane is 'none'. The next probe can settle the new cue incrementally, leaving the retired voices in offBounds. It still calls their finders when marking bounds, and repeating the batches retains more retired voices and their callbacks.
- evidence: read
- severity: low
- size: line
- cause: compaction treats zero writes as no off-lane bounds
- confidence: likely

## Files read

src/engine/lanes/lanehost.ts
src/engine/lanes/lanes.ts
src/engine/lanes/lanevoices.ts
src/engine/lanes/meet.ts

<!-- done: 5 findings, files read: 4 -->
