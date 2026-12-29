## A retained current-time projection loses its sampled selector value after the live mix advances
- where: src/engine/mix/signals/blend.ts:119 (ownBlend)
- scenario: Use the stateful counter selector from the current-time projection test. Probe a subject, save `m.project(m.now)` without probing it yet, then sync and probe the same subject on the live mix. The later live selector read overwrites the one cell that the projection's lazy lookup uses. Its first probe now misses the copied frame's selector value and runs the selector again. It should return the blend pose already sampled at the projected frame, whether the projection is first probed before or after the next live probe.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts
- size: design
- cause: projection reads from a mutable latest-value cache
- confidence: sure

## Projecting the first frame after a sleeping follower spends the sleep moving
- where: src/engine/mix/signals/follow.ts:34 (gapOf)
- scenario: Use the inert-signals test's mix weighted by `slew(level(0), { riseMs: 100 })`, let it become inert at time 200, and set the level to 1. Before the next live sync, project the mix time that a sync at 60000 would reach. The projection counts the time since the last read and can already return weight 1. The actual first sync wakes the follower at that frame and returns weight 0. The projected first wake frame should leave the follower at the same starting weight. `lag` uses the same gap calculation.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts, src/engine/history/tape/project.ts, src/engine/mix/signals/signals.ts
- size: design
- cause: projection uses live follower wake notes without modeling its own wake
- confidence: sure

## A projected blend substitutes a rebuilt member’s sampling gap for the selector’s gap
- where: src/engine/mix/signals/blend.ts:115 (ownBlend)
- scenario: Let a blend with a stateful first member sample a selector such as `(_, s) => Math.min(s.dt / 100, 1)` at time 1000. Seek that member back within its voice, for example from elapsed 1000 to 500, so its record has to rebuild. Compare a projection of the next frame at 1016 with syncing and probing there. The live blend still has the selector's timestamp of 1000 and passes 16 ms. The ahead copy starts with an empty selector store, so its first selector read uses the rebuilt member's gap from its newly placed origin. The selector should retain its own sampling clock across member rebuilds in either read.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts
- size: design
- cause: ahead copies discard the selector’s previous sampling timestamp
- confidence: likely

## Files read

src/engine/mix/signals/around.ts
src/engine/mix/signals/blend.ts
src/engine/mix/signals/follow.ts
src/engine/mix/signals/reading.ts

<!-- done: 3 findings, files read: 4 -->
