## A same-frame pull can return a new pose while atRest keeps answering for the previous pose
- where: src/engine/mix/signals/rests.ts:34 (restsNow)
- scenario: Use a sum channel and a constant nonzero patch weighted by level(0). After sync, call atRest(subject), probe(subject), set the level to 1, and pull the same subject without another sync. With lanes disabled, the pull writes the nonzero pose but atRest still returns true, so a host using it to skip writes can discard the new pose.
- evidence: read
- severity: medium
- fix: src/engine/mix/probe.ts, src/engine/lanes/pull/pull.ts
- size: function
- cause: pose rest stamps are written by probe but survive newer pull output
- confidence: sure

## A dry atRest result survives a reported input change before any pose is read
- where: src/engine/mix/signals/rests.ts:47 (restsNow)
- scenario: With lanes disabled and a constant nonzero patch weighted by level(0), call atRest(subject) after sync before probing, then set the level to 1 and call atRest again. The second check returns true from the first dry fold even though a probe at that same time would now return a nonzero pose. A host that checks atRest before probing can skip that pose.
- evidence: read
- severity: medium
- size: function
- cause: dry folds and returned poses share one cache stamp with no input revision
- confidence: sure

## A paused follower can keep a ticker awake after snapping to its target
- where: src/engine/mix/signals/follow.ts:25 (note)
- scenario: Pause a mix whose frozen voice is weighted by slew(level(1), { from: 0, riseMs: 100 }). Probe while paused to leave the follower at 0, then set the level to 0 and keep syncing and probing. The follower has now reached its target, but inert stays false because its earlier moving read has the same mix timestamp as all later paused frames.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/signals.ts, src/engine/mix/signals/rests.ts
- size: design
- cause: follower movement is stamped by mix time instead of frame
- confidence: sure

## Moving a spatial blend selector leaves the blend picking the old stop
- where: src/engine/mix/signals/blend.ts:150 (blended), src/engine/mix/signals/blend.ts:207 (laneRead)
- scenario: Plot a subject at a ball's center and blend two constant keys patches with distinct values using m.around(ball) as the selector. After syncing and probing, call m.put to move the subject beyond the radius and probe it again without syncing. The selector's new value is 0, but the blend reuses the old value of 1. Moving the subject requests a lane refill, yet the blend's lane cache also still accepts the old stamp.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts, src/engine/mix/hosts.ts
- size: design
- cause: blend read stamps omit spatial invalidation
- confidence: sure

## Seeking a blend back can make its stateful selector jump backward when the first member retires
- where: src/engine/mix/signals/blend.ts:85 (rejoin), src/engine/mix/signals/blend.ts:177 (blended)
- scenario: Use history and a two-member blend whose selector increments a counter held with setting.keep and returns the count divided by 10, as in the blend tests. Probe several frames, seek back to a saved frame where both members have the counter, then probe two more frames before fading the first member out at once. Snapshot restoration clones each member's counter separately, so only the first member's counter advances in those two frames. When the second member takes over, it reads its older counter and the weight jumps backward.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/history/history.ts
- size: design
- cause: restoring subject snapshots breaks shared selector state and rejoin only restores membership
- confidence: sure

## A nested keep can make blend members share patch state they should own separately
- where: src/engine/mix/signals/blend.ts:177 (blended), src/engine/mix/signals/blend.ts:227 (shareKept)
- scenario: Use two blend patches that call the same helper with setting.keep but initialize its state differently. On the first frame the selector picks the first patch, which makes its own helper state while the silent second patch makes none. On a later frame, the selector probes a newly met subject on another mix whose patch calls keep, then picks the second member. The nested keep increments the global count, so shareKept takes the first member's existing helper entry as if the selector just added it. The second patch then receives the first patch's state instead of running its own initializer.
- evidence: read
- severity: low
- fix: src/engine/mix/signals/reading.ts, src/engine/voice/setting.ts
- size: design
- cause: a global keep count is used to infer which entries a selector added to one record
- confidence: sure

## Files read

src/engine/mix/signals/blend.ts
src/engine/mix/signals/follow.ts
src/engine/mix/signals/reading.ts
src/engine/mix/signals/rests.ts
src/engine/mix/signals/signals.ts

<!-- done: 6 findings, files read: 5 -->
