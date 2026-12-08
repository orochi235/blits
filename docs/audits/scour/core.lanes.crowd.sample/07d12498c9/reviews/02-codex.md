## Crowds retain every distinct spring law after its row is gone
- where: src/engine/lanes/crowd/rows.ts:299 (lawKeyed)
- scenario: Keep one named motion voice alive on a numeric channel and repeatedly cue and finish named springs with different stiffness values on that channel. Each law gets a map entry. Burying and compacting the dead rows never removes those entries, and regroup clears the map only when no crowds remain. The map keeps growing with past cues even when the live row count stays bounded.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: law cache lifetime exceeds row lifetime
- confidence: sure

## A NaN weight signal contaminates a filled motion lane's output
- where: src/engine/lanes/crowd/sample.ts:203 (runMotion)
- scenario: Let a wide numeric tween with a weight signal contribute normally until its subject has a settled run with no pending updates. Have the signal return NaN on the next fill, for example from an unavailable measurement. The fast branch folds the sample with NaN into the channel, corrupting the accumulated value. The general path and the same lane's `move` branch both skip a weight that is not positive.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the fast branch checks for nonpositive weight with a comparison that misses NaN
- confidence: sure

## Crowd rebuilds can assign the idle state of a different channel list
- where: src/engine/lanes/crowd/rows.ts:106 (join)
- scenario: Keep separate crowds on the numeric channels `["a", "b"]` and `["a b"]`. Let the first crowd be active and the second idle, then cue on another channel to trigger a rebuild. Both old channel lists serialize to "a b", so the second crowd becomes active while its placed subjects retain the old idle counts. The counts can keep those subjects on the general path and are incremented again if the crowd idles. Each rebuilt crowd should retain its own idle state.
- evidence: read
- severity: low
- fix:
- size: line
- cause: joining channel names with a space loses channel boundaries
- confidence: sure

## Wide motion fills ignore a voice's explicit `within` bound
- where: src/engine/lanes/crowd/sample.ts:86 (runMotion)
- scenario: Place several subjects inside a ball and cue a tween over them with `within: ball` and a weight signal of `() => 1`. Probe all of them until the wide lane is filling, then move one subject outside the ball and advance to the next frame. The motion fill still calls the signal and folds the tween for the outside subject. The general path skips the signal and gives the subject no contribution outside the ball.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts
- size: function
- cause: the motion fill bypasses bounded dispatch
- confidence: sure

## A silent wide tween can reuse a sample it never contributed
- where: src/engine/lanes/crowd/sample.ts:148 (runMotion)
- scenario: Warm up a wide tween on a numeric lane, set its handle weight to zero, then sync and probe a subject from the lane. At that same timestamp set the tween's subject value and restore weight to one. The silent fill marked the row as sampled before checking its weight. The patch's change materializes that old sample, and the refill's `settle` saves it as the probe's delta. A second probe therefore reuses the old value. The general path records no delta at zero weight, so the second probe should see the newly set value.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a silent fill records a reusable sample
- confidence: sure

## Files read
src/engine/lanes/crowd/rows.ts
src/engine/lanes/crowd/sample.ts

<!-- done: 5 findings, files read: 2 -->
