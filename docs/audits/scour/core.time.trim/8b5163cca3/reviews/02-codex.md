## Trimming protects the wrong pass of marks for a voice that starts backward
- where: src/engine/time/trim.ts:485 (zonesIn)
- scenario: Cue a looping voice at elapsed 9500 with 1000 ms passes and rate -1. Run it backward to 3200, then play forward with a different rate each frame. A mark 500 ms into a pass dates from the forward crossing of elapsed 3500, because the mark reader selects its pass from the low point of the initial backward leg. Once those forward clocks age out, compaction can discard or join the clock that crossed 3500 and change the date of that existing mark. The mark's crossing should stay exact under the ordinary retention budget.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts, src/engine/time/trim.ts
- size: design
- cause: trim and the mark reader select protected elapsed times from different starting positions
- confidence: likely

## An owner seek loses its landing when the child is also written in that frame
- where: src/engine/time/trim.ts:112 (legsOf)
- scenario: Run an owned staggered voice past a met subject's delay, seek the owner backward with state kept, then change the child's rate in the same frame. The owner seek is in the break list at the child's new stint's `since`. The preceding interval stops on the before-seek side and the next interval skips that break without marking the landing. Trimming then judges clocks that re-cross the delay against the old high-water mark and can discard the clock needed to date the subject's new crossing. Making the child write a frame later marks the landing and resets that high-water mark.
- evidence: read
- severity: medium
- size: function
- cause: breaks at a stint boundary are consumed without carrying their seek flag
- confidence: likely

## Waking retimes clock writes from before the mix went to sleep
- where: src/engine/time/stints.ts:331 (wokeStints)
- scenario: Pause a mix with a live voice at mix time 100, seek the voice while awake, and sync with the mix still paused so the seek is established at 100. Read `inert` to let the mix sleep. Resume the mix and change the voice's rate before the next sync. This write belongs to the sleep, but it shares `since: 100` with the awake seek. When a later sync wakes the mix, both stints are moved to the wake time. The already-established seek should still apply at 100, including to historical clock reads and origin queries.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/time/transport/doze.ts, src/engine/time/stints.ts
- size: design
- cause: the sampled timestamp doubles as a sleep membership marker
- confidence: sure

## Trimming misses an owner's turn when an ancestor runs back over a saved rate change
- where: src/engine/time/trim.ts:205 (breaksOf)
- scenario: Nest a voice under two owners. Change the immediate owner's rate from positive to negative while the outer owner moves forward, then reverse the outer owner. On the return, the immediate owner's clock first increases under the negative rate and then decreases when it switches back to the saved positive-rate stint. The switch can fall strictly inside a long stint of the innermost voice. Trim sees the original write and the outer owner's reversal, but no break at the return crossing. If the readings at the two ends of the return interval are below a met delay, trim can miss the clock that took the innermost voice through that delay in the middle and discard its exact date.
- evidence: read
- severity: medium
- size: design
- cause: breakpoints include rate-write times and intrinsic ramp turns but omit stint reactivation times
- confidence: likely

## Files read

src/engine/time/limits.ts
src/engine/time/stints.ts
src/engine/time/trim.ts

<!-- done: 4 findings, files read: 3 -->
