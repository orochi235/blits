## The documented zero weight at the edge conflicts with hard-edge easing
- where: src/engine/mix/signals/around.ts:102 (around)
- scenario: Plot a dot at (2, 0) and weigh its voice with `around({ x: 0, r: 2 }, { ease: { steps: 1, jump: 'start' } })`. The dot gets weight 1 because the signal evaluates the easing at 0 on the boundary. The public `Mix.around` contract says the weight is 0 at r and beyond. The existing hard-disk guidance and inclusive reference implementation support keeping the behavior and documenting the easing exception.
- evidence: read
- severity: low
- fix: src/types/mix.ts, site/src/pages/glossary.mdx
- size: line
- cause: the API describes the linear endpoint as a guarantee for every easing
- confidence: sure

## Projected finder reads can disagree with the live frame and with each other
- where: src/engine/mix/signals/bound.ts:204 (inBound)
- scenario: Use a finder over a visible set as in the finder guide, with lanes disabled. Sync and probe A with the finder returning A. Switch the visible set to B before the next sync. A live probe of B still uses the cached frame answer and returns rest. A probe of B through `project(m.timestamp)` instead includes the voice, despite the current-time projection contract. Probing both subjects through one projection also calls the finder twice and can pick up a different visible set on each probe. A full-list finder scanned once per projected subject makes reading the whole list quadratic.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts, src/engine/history/tape/project.ts
- size: design
- cause: projected reads bypass the frame snapshot and query the finder for every subject
- confidence: sure

## A current-time projection admits subjects outside the live frame's ball
- where: src/engine/mix/signals/bound.ts:212 (inBound)
- scenario: Plot A at x=0 and B at x=10. Cue a direct `around` weight with center 0 and radius 2, sync, and probe A so the bound snapshots that ball. Move the ball to x=10 without syncing. The live frame excludes B as documented, but projecting the current mix time and probing B reads it at full weight. The projection tests the moved ball for membership, while a live probe would retain the old membership and evaluate the live weight only within it.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: function
- cause: the projected membership test bypasses a ball already snapped for the current live frame
- confidence: sure

## A receiver's filled lanes miss position updates in an `around` signal's source mix
- where: src/engine/mix/signals/around.ts:19 (eachBall)
- scenario: Use the cross-mix pattern covered by `around.test.ts`. Plot several shared subjects in a source mix, then cue an ordinary numeric voice in a receiver using `source.around(ball)`. Probe all subjects across frames so the receiver has a busy lane. After filling it, use `source.put` to move one subject from the center to outside the ball, then probe that subject again on the receiver before its next sync. The receiver can reuse the old weighted result, while the general path reads the updated source coordinates and gives weight 0. `source.put` requests a refill only on the source and leaves the ball itself unchanged.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts, src/engine/lanes/qualify.ts, src/engine/lanes/lanes.ts
- size: design
- cause: lane dependency tracking retains ball fields but drops the source mix's spatial updates
- confidence: sure

## Files read
src/engine/mix/signals/around.ts
src/engine/mix/signals/bound.ts

<!-- done: 4 findings, files read: 2 -->
