## A laned around signal misses position changes in its source mix
- where: src/engine/mix/signals/around.ts:19 (eachBall)
- scenario: As in the cross-mix around test, cue a receiver with a weight from source.around(ball). Once the receiver has filled lanes, use source.put to move the subject outside the stationary ball and probe the receiver again before advancing its clock. A direct signal read returns 0, but the receiver can reuse the old nonzero lane weight. The receiver watches ball coordinates only, and put invalidates the source's lanes only.
- evidence: read
- severity: medium
- fix: src/engine/lanes/qualify.ts, src/engine/lanes/lanes.ts, src/engine/mix/plot.ts
- size: design
- cause: source position changes missing from the lane dependency snapshot
- confidence: sure

## A live probe nested in a historical projection reads projected positions
- where: src/engine/mix/signals/around.ts:81 (around)
- scenario: On a transport with history, plot a subject, then drop it from the source mix. From a patch evaluating a projection before the drop, call a live receiver's probe for that subject. Give the receiver a weight from source.around(ball) and disable its lanes. The standalone live probe reads weight 0 because the source no longer has the subject's index. The nested live probe instead reads the restored historical index and can return a nonzero weight. Probe sets reading.mix to the live receiver, but around still takes the source's copy from the enclosing projection.
- evidence: read
- severity: medium
- fix: src/engine/mix/probe.ts, src/engine/history/tape/project.ts
- size: function
- cause: spatial projection context leaks across a nested live read
- confidence: sure

## A finder reruns for every subject in the same projection frame
- where: src/engine/mix/signals/bound.ts:204 (inBound)
- scenario: Project once and probe each of 1,000 placed subjects for a voice whose finder emits all 1,000 visible indices. The projection allocates a 1,000-entry buffer and reruns the finder at every probe, then scans the result for membership. The documented once-per-frame finder contract and the live path both call it once and reuse membership. A finder that captures and resets a per-frame visibility queue can also give later projected subjects a different answer from the first.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts, src/engine/history/tape/copy.ts
- size: design
- cause: projected membership bypasses the frame cache without a private replacement
- confidence: sure

## A failed bounded fill forgets rows whose weights still need clearing
- where: src/engine/mix/signals/bound.ts:248 (runBounded)
- scenario: Probe two subjects inside a bounded lane until both have nonzero lane weights. Move the ball so it excludes the second subject, then let the first subject's patch throw once during the next fill. The exception skips the loop that clears the second subject's row, after runBounded has already swapped its lit lists. On a later successful fill the old list contains only subjects visited before the throw, so the second subject is never cleared. A lane probe can report its old nonzero weight through weightOf even though it is outside the bound.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts
- size: function
- cause: lit-list rotation commits before the fill succeeds
- confidence: sure

## A projection at the live time reaches subjects the live ball bound still excludes
- where: src/engine/mix/signals/bound.ts:212 (inBound)
- scenario: Disable lanes, plot subjects at x=0 and x=10, and cue a voice with a ball of radius 2 centered at x=0 and a signal that is positive inside it. Sync and probe once to capture the bound, then move the center to x=10 without syncing. A live probe of the second subject is still outside the frame's bound, but project(mix.now).probe of that subject uses the moved ball and contributes immediately. The project API says a read at the current time shows what probe shows.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: function
- cause: current-time projection bypasses the live ball snapshot
- confidence: sure

## The documented zero weight at the around edge has exceptions
- where: src/engine/mix/signals/around.ts:102 (around)
- scenario: Use the documented hard-edged disk easing, { steps: 1, jump: 'start' }, with a subject at x=2 and a ball centered at x=0 with radius 2. The code feeds 0 into the easing at the boundary, so the disk returns 1 exactly at r. The public API and explainer promise 0 at r. An edge-inclusive disk is useful, but a caller using that promise to match a separate distance cutoff gets different results on the boundary.
- evidence: read
- severity: low
- fix: src/types/mix.ts, site/src/pages/signal.mdx, site/src/pages/glossary.mdx
- size: line
- cause: docs describe the default easing's boundary for all easings
- confidence: sure

## Files read
src/engine/mix/signals/around.ts
src/engine/mix/signals/bound.ts

<!-- done: 6 findings, files read: 2 -->
