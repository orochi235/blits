## An arc cued into its hold can replace a donor with an enter that has already ended
- where: src/engine/marks/arc-cue.ts:120 (cueArc)
- scenario: With a donor playing, cue an arc with seek: 250, a 100 ms replacing spring enter for the donor's subjects, a 300 ms active hold, and no blend. The enter has no weight at 250 ms, but playsPart only checks whether its segment ever has positive length. The start check succeeds because the enter's start is behind the arc's elapsed time, so the cue takes the donor's subjects out on behalf of a part the arc has skipped. A skipped enter should leave the donor alone, as it does for an empty part.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: tests the part's nominal length and start without testing whether its blend has ended at cue time
- confidence: sure

## A waiting voice's timing uses the mix rate now instead of the rate at its opening
- where: src/engine/marks/course.ts:466 (paceAt)
- scenario: On a running mix at rate 1, schedule a finite voice to start beyond a 100 ms mix ramp to rate 3. Ask timing while the ramp is still in progress and the voice is pending. timing passes the future opening to paceAt, but paceAt uses the mix's current rate and current ramp flag. It reports the current rate and an undefined pass even though the opening is on the straight rate-3 clock and a 300 ms pass takes 100 host ms there.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: live rate and ramp flag used for a future clock sample
- confidence: sure

## A permanently held voice under an eased remap has no reported pass length
- where: src/engine/marks/course.ts:485 (paceAt)
- scenario: Cue an owner with rate: 0, seek: 50, and an ease-in remap over a 100 ms window. Give it a 300 ms child starting at 0. The child's clock is held indefinitely at an interior point, but timing reports rate 0 and pass undefined because paceAt flags the remap as bending the clock based on position alone. The Timing contract gives pass Infinity for a held clock. The owner never moves through the curve.
- evidence: read
- severity: low
- fix:
- size: function
- cause: remap curvature flagged even when its input clock is stationary indefinitely
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/course.ts
src/engine/marks/marked.ts

<!-- done: 3 findings, files read: 3 -->
