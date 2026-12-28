## A joining array callback can bypass the qualification rule for crowds
- where: src/engine/lanes/qualify.ts:422 (retouch)
- scenario: On two numeric vector channels x and y, cue a single-subject fn that writes both, plus a keys voice that writes y. Probe to qualify them, then cue another single-subject fn that writes only x and probe again. The existing crowd keeps x laned, so retouch joins the new fn. Full qualification does not count the existing crowd callback as a supporting writer on x, so it leaves the new fn off and closes both channels through the first fn. Identical voices therefore take different execution paths depending on whether a probe occurred between cues.
- evidence: read
- severity: medium
- fix: src/engine/lanes/qualify.ts
- size: function
- cause: incremental admission skips the array-callback heuristic
- confidence: sure

## A same-frame refill can skip a bounded voice on a newly probed subject
- where: src/engine/lanes/off.ts:100 (markBounds), src/engine/lanes/off.ts:56 (markSubject)
- scenario: Plot two subjects inside a ball. Use an off-lane bounded glow and an independent busy lane, as in the bounded glow tests. Probe the first subject to mark the bounds while the second has no lane slot. Probe the second, which gets a slot and reads the glow on the general path. Change a level feeding the independent lane and probe the second subject again without syncing. The level change refills the lanes without changing the frame. The second slot now has a current lane result, but its bounded bit was never set, so the lane-only return skips the glow that should still contribute.
- evidence: read
- severity: medium
- fix: src/engine/lanes/off.ts, src/engine/lanes/subjects/lanesubjects.ts
- size: function
- cause: bound marks are cached across changes to subject numbering
- confidence: sure

## A throwing motion easing can leave qualification stamped with the old lane layout
- where: src/engine/lanes/qualify.ts:84 (requalify), src/engine/lanes/qualify.ts:136 (requalify)
- scenario: Fill a wide tween on a numeric sum channel until its lane holds a bare sample. Cue a stateful writer on the same channel, then make the tween's custom easing throw once when the old sample is materialized by leave. The exception occurs after requalify stamps the version and consumes the touches, but before it replaces the lane layout or marks the stateful writer's reach. The next probe can fill the old lane and return its pose alone, skipping the new writer even though the easing now succeeds.
- evidence: read
- severity: medium
- fix: src/engine/lanes/qualify.ts
- size: function
- cause: qualification commits before throwable lane teardown
- confidence: sure

## A failed incremental crowd removal retains the retired tween's row and watcher
- where: src/engine/lanes/qualify.ts:373 (retouch), src/engine/lanes/qualify.ts:389 (retouch)
- scenario: Cue a single-subject tween with a custom easing and keep another writer on its numeric channel. Probe through a busy fill that leaves the tween's crowd sample bare. Fade the tween out immediately, and have the easing throw once when the next probe tries to remove the row. Retouch has already cleared the retirement touch. Bury throws before it clears the row, releases the seat, or detaches the motion watcher. Subsequent probes have no touch to retry the removal. Even if the row stops folding when its flags are refreshed, the retired tween remains seated and watched until an unrelated qualification.
- evidence: read
- severity: medium
- fix: src/engine/lanes/qualify.ts, src/engine/lanes/crowd/rows.ts
- size: function
- cause: retirement touch is consumed before row removal succeeds
- confidence: sure

## Files read

src/engine/lanes/lanehost.ts  
src/engine/lanes/off.ts  
src/engine/lanes/qualify.ts

<!-- done: 4 findings, files read: 3 -->
