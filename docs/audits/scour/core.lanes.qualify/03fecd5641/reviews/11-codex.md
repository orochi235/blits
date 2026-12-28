## An unbounded voice prevents cleanup of bounded voices' read records
- where: src/engine/lanes/off.ts:117 (rebuildBounds)
- scenario: Keep a numeric lane, an unbounded off-lane voice and a bounded off-lane voice active together. Repeatedly place and probe new object subjects inside the bound, then drop host references to them. The bounded voice records each positive-weight read in its strong Bound.reads map. When the subject numbers are reclaimed, the host's slot cleanup leaves those entries alone. Because offAll is already true, rebuildBounds skips the loop that removes entries for reclaimed slots. The map grows for as long as the unbounded voice plays.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: global fallback skips record pruning
- confidence: sure

## A throwing tween can leave an interrupted qualification marked current
- where: src/engine/lanes/qualify.ts:136 (requalify)
- scenario: Play a numeric tween with custom easing over multiple subjects with staggered starts, and probe until the lane has bare samples at different progress values. Cue a patch that writes the tween's numeric channel plus a channel without lane support. Let the easing throw once when qualification materializes a bare sample to move the tween off its lane, then probe again with the easing working. Qualification already stamped the current version and drained the touches before calling leave. The throw bypasses the recovery around fixRows, so the retry can fill the old lanes and skip the new patch under the old whole-lane decision.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: qualification stamped before throwable lane teardown
- confidence: sure

## Incremental qualification reports the wrong reason for a shared channel
- where: src/engine/lanes/qualify.ts:415 (retouch)
- scenario: Put a fitting keys voice and an unfitting patch that declares host reads on the same stock array sum channel. Probe so their shared channel stays off lanes. Then cue a plain function patch writing that array channel for one subject. The incremental path reports calls in the voice outline. Starting with all three voices before the first probe reports shared for the same function patch, since the fitting keys voice satisfies keepCallsOff and the patch with host reads closes the channel.
- evidence: read
- severity: low
- fix:
- size: function
- cause: closed channel treated as absence of fitting writers
- confidence: sure

## Files read

src/engine/lanes/lanehost.ts
src/engine/lanes/off.ts
src/engine/lanes/qualify.ts

<!-- done: 3 findings, files read: 3 -->
