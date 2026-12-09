## Pausing an arc after its enter moves its already reached in mark
- where: src/engine/marks/arcs.ts:217 (arcMark)
- scenario: Cue a 100 ms enter and a 500 ms active, sync to 150 ms, and set the arc handle's rate to zero. The arc reached in at 100 ms, but its in mark asks its current paused clock when it reads 100. The inverse returns the pause's anchor time of 150 ms, so the mark moves by 50 ms.
- evidence: read
- severity: medium
- fix: src/engine/marks/arcs.ts
- size: function
- cause: current clock used for a completed transition
- confidence: sure

## A scheduled fade in the hold initially advertises an exit that will never play
- where: src/engine/marks/arcs.ts:172 (partEnd)
- scenario: Cue a 100 ms active and a 100 ms exit with history, then schedule a 300 ms fade at 50 ms. Before the fade starts, the exit child still lists its start at 100 ms because its segment uses the original hold and the predicted arc end is 350 ms. Once the fade starts, the exit start disappears because the exit is suppressed. A placement anchored to that child can already have used the impossible start.
- evidence: read
- severity: medium
- fix: src/engine/marks/arcs.ts, src/engine/marks/marks.ts
- size: function
- cause: part segment prediction ignores the scheduled fade
- confidence: sure

## A voice cued with an arc handle as its owner is silently muted
- where: src/engine/marks/arcs.ts:109 (arcShare)
- scenario: Cue an open arc, then cue an ordinary patch with the returned ArcHandle as its owner at the current arc time. ArcHandle extends OwnerHandle and the cue succeeds. The child keeps part -1, so the segment lookup returns undefined and the arc multiplies the child's weight by zero on every frame.
- evidence: read
- severity: medium
- fix: src/engine/marks/arcs.ts, src/types/arc.ts
- size: design
- cause: ordinary owner children have no arc part
- confidence: sure

## A named mark crossed forward after reversing a backward voice is never listed
- where: src/engine/marks/marks.ts:162 (insideOf)
- scenario: Cue a 100 ms patch with rate -1, seek 80 and a named mark at 50 ms. After 40 ms set its handle rate to 1. The clock now reaches 50 ms running forward at mix time 50 ms, but the mark planner uses 80 from the original backward clock as its lower bound and looks for the mark in a nonexistent second pass.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts, src/engine/time/origin.ts
- size: function
- cause: pass selection uses the original clock even after a turnaround
- confidence: sure

## A replacing enter leaves a partial arc when cued after the mix goes inert
- where: src/engine/marks/arc-cue.ts:87 (cueArc)
- scenario: Sync an empty mix, let the frame loop read inert as true, then cue an arc with a finite enter duration and a fresh spring enter specifying replaces and subjects. The preflight uses the last sync as the owner's start and accepts the enter. The actual owner cue defers its start to the next sync because the mix is asleep. The child cue then rejects the replacement as future and the accepted owner remains in the mix.
- evidence: read
- severity: medium
- fix: src/engine/marks/arc-cue.ts, src/engine/voice/cue.ts
- size: function
- cause: arc preflight and cue use different default start rules
- confidence: sure

## Reduced motion rewrites the in mark of a voice that already finished
- where: src/engine/marks/marks.ts:113 (fullIn)
- scenario: Under history, cue a 100 ms voice with a 30 ms fade-in at time zero and let it finish. Its in mark is at 30 ms. Enable reduced motion and sync again. A marks query over the same past interval now reports in at zero, even though the completed voice faded in over 30 ms.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts, src/engine/marks/marked.ts
- size: design
- cause: completed fade-in is recomputed with the current motion preference
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/listed.ts
src/engine/marks/marked.ts
src/engine/marks/marks.ts
src/engine/marks/scored.ts

<!-- done: 6 findings, files read: 6 -->
