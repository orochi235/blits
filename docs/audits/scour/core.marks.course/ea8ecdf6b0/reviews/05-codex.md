## An arc sought into its exit can replace a donor with an active part that never plays
- where: src/engine/marks/arc-cue.ts:121 (cueArc)
- scenario: After syncing, play a spring tagged `drag` on a named subject. Cue an arc with no enter, a fresh active spring with `replaces: 'drag'` on that subject, a 100 ms hold, a 200 ms exit, no blend, and `seek: 150`. The active part has positive length and its start is behind the cue's elapsed time, so the replacement proceeds. The arc opens in its exit and runs forward, so its active part contributes zero weight throughout. The donor should survive a part that never takes over.
- evidence: read
- severity: medium
- fix: src/engine/marks/arcs.ts
- size: function
- cause: replacement eligibility checks segment length and start but ignores the segment's end
- confidence: sure

## A paused child's pass length becomes undefined under an eased owner
- where: src/engine/marks/course.ts:480 (paceAt)
- scenario: Give an owner a 400 ms ease-in remap, cue its child at local time zero with a 100 ms patch and `rate: 0`, then sync into the owner's remap window. `timing(child)` returns rate zero and an undefined pass because the owner's remap sets `bent`. The child's own clock holds throughout the window and beyond it, so its pass length should be Infinity, as it is under a linear owner and as `Timing.pass` specifies for a held clock.
- evidence: read
- severity: low
- fix: src/engine/marks/timing.ts
- size: function
- cause: a curve on an ancestor is counted as bending a permanently stopped child clock
- confidence: sure

## Timing uses the mix's current speed for a voice opening after a mix-rate ramp
- where: src/engine/marks/course.ts:467 (paceAt)
- scenario: Sync at host time 0, ramp the mix from 1 to 2 over 100 host ms, and inspect a pending 100 ms patch scheduled to start at host time 200. At its opening the ramp is over and the mix runs at 2, so `timing` should give rate 2 and a 50 ms pass. Although the caller supplies the opening mix time, `paceAt` reads the current mix rate and ramp flag, giving rate 1 and an undefined pass.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/pace.ts
- size: function
- cause: live transport pace is read at the current sample instead of at the requested time
- confidence: sure

## Invalidating the mark index for an arc retains the old entries after all voices leave
- where: src/engine/marks/marked.ts:74 (MarkIndex.touch)
- scenario: Run a scene with many marked voices and an arc, query `marks` to build the index, then let the scene finish and keep the mix alive. Touching the arc sets `all` without releasing the old arrays. Later touches and drops skip index maintenance while `all` is set, so the old entries and their mark names remain allocated after the voices are gone, until another query rebuilds the index. The full invalidation should release the obsolete entries when it happens, as `reset` does.
- evidence: read
- severity: low
- size: line
- cause: the arc path requests a rebuild without clearing the invalidated index
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/course.ts
src/engine/marks/marked.ts

<!-- done: 4 findings, files read: 3 -->
