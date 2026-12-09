## The around source comment promises zero for the documented hard disk at its edge
- where: src/engine/mix/signals/around.ts:68 (around)
- scenario: Use the hard-edged disk easing recommended by checkWithin, { steps: 1, jump: 'start' }, with a ball at x=0 of radius 2 and a plotted subject at (2, 0). The comment promises zero at r, but the inclusive distance test calls shape(0), which returns 1 for this easing. The documentation should describe the edge as the easing's value at 0, which is 0 for the default easing.
- evidence: read
- severity: low
- fix: src/types/mix.ts, site/src/pages/glossary.mdx
- size: line
- cause: default easing behavior documented as unconditional
- confidence: sure

## Moving a subject in the source mix leaves a receiving mix's around lane stale
- where: src/engine/mix/signals/around.ts:19 (eachBall), src/engine/mix/signals/around.ts:51 (ballsStand)
- scenario: Use source.around(ball) as a receiver voice's weight, as in the cross-mix around test, and warm the receiver's lanes with enough subjects. After a fill, move a source subject from the center to outside via source.put and probe that subject again at the same receiver time. A receiver lane can still return the old full weight. The signal reads the source's live positions, while its receiver-side dependency snapshot only tracks the ball fields. put and moved invalidate the source's lanes alone, and neither increments the global input counter checked by the receiver.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts, src/engine/lanes/qualify.ts, src/engine/lanes/lanes.ts
- size: design
- cause: spatial dependencies omit the source positions
- confidence: sure

## A projected frame reruns the finder for each subject
- where: src/engine/mix/signals/bound.ts:204 (inBound)
- scenario: Use the documented scene.near finder, then create one projection and probe each of 10,000 placed subjects through it. Each subject read allocates an index buffer for all 10,000 subjects, runs the same spatial query, and scans the answer. The finder contract calls for one query per frame, and live probes already share a stamped answer. The projected frame needs its own cached answer so it can share work without overwriting the live frame.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts, src/engine/history/tape/copy.ts
- size: design
- cause: projections bypass the finder cache entirely
- confidence: sure

## A thrown bounded lane read can strand weights for subjects that left the bound
- where: src/engine/mix/signals/bound.ts:248 (runBounded)
- scenario: Warm a bounded lane with several subjects at the original ball location until it stores positive weights for them. Move the ball to a disjoint area where a custom weight or patch throws once during lanes.one. The throw skips the loop that zeros the old rows. The next fill takes its old list from the incomplete new list and clears the spare list containing those original subjects. Their old row weights remain stored even after a successful fill, so the handle can report a previous positive weight for an excluded subject instead of clearing it.
- evidence: read
- severity: low
- fix: src/engine/lanes/keys/fill.ts
- size: function
- cause: tracked slots are replaced before their cleanup succeeds
- confidence: likely

## An implicit around bound can call an unrelated find method on the ball
- where: src/engine/mix/signals/bound.ts:69 (Bound constructor), src/engine/mix/signals/bound.ts:96 (confine)
- scenario: Reuse a scene's search object, with x, y, and r fields and a find method, as the Ball passed to mix.around. The signal uses the ball coordinates and can give 1 to a subject at the center. Cued as a weight, the exact same signal can give the subject nothing if that object's find method returns an empty result. The implicit bound is specified by around's ball geometry, but the constructor treats the object as an explicit Finder solely because it has a method named find.
- evidence: read
- severity: low
- fix:
- size: function
- cause: implicit ball routed through explicit finder detection
- confidence: sure

## Files read

src/engine/mix/signals/around.ts
src/engine/mix/signals/bound.ts
<!-- done: 5 findings, files read: 2 -->
