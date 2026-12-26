## An outside-bound member still in its stagger can move its role ahead of an intervening voice
- where: src/engine/lanes/pull/gather.ts:69 (gatherRole)
- scenario: Cue two members of an overlay-color role with an independent overlay-color voice between them. For a subject outside the first member's bound and still waiting out its stagger, let the independent voice and the second member both contribute opaque colors. The non-inline gather stamps the first member as the role's lead before testing its time, so the role's layer goes underneath the independent layer. The general path checks shown time before returning its outside-bound zero-weight role delta, so the waiting member takes no place and the role's layer goes on top.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts
- size: function
- cause: bound exit bypasses the test for whether a member shows at this time
- confidence: sure

## An ink role drops signed coverage when its only active member writes a four-component color
- where: src/engine/lanes/pull/gather.ts:180 (gatherInto)
- scenario: Use an ink() role with a single contributing patch that returns [0.2, 0.4, 0.1, -3], the signed four-component input exercised in test/gpu/color.gpu.ts. The lane sends the first value through turnToward to fill its five axes. That calls lerpInk at u = 1, which turns the contribution into five zeros. The general role carries the first value directly to ink.fold, which widens and sums the signed coverage. An independent positive ink contribution therefore combines with different coverage on the two paths.
- evidence: read
- severity: low
- fix: src/values/geometry/turns.ts
- size: function
- cause: endpoint interpolation used in place of widening the first contribution
- confidence: sure

## Duplicate replacement writes share one band on lanes but use separate bands off lanes
- where: src/engine/lanes/pull/gather.ts:464 (gate)
- scenario: Use the duplicate writes-list pattern exercised in test/engine/lanes/pull/pose-edges.test.ts for a color(last()) field. While a second off-lane writer keeps the channel on the general path, read the first voice above the on threshold so both entries latch on. Remove the blocker and read the first voice at a positive weight below the off threshold on its lane. Then bring back an off-lane writer and read with the first voice's weight between the thresholds. The lane closed only the first band via indexOf, so the second occurrence can still put the color back on the general path even though the voice crossed the off threshold.
- evidence: read
- severity: low
- fix: src/engine/lanes/keys/fill.ts
- size: function
- cause: band indexed by first matching channel rather than write occurrence
- confidence: likely

## Files read

src/engine/lanes/pull/copyout.ts
src/engine/lanes/pull/gather.ts
src/engine/lanes/pull/probes.ts
src/engine/lanes/pull/sample.ts
src/engine/lanes/pull/written.ts

<!-- done: 3 findings, files read: 5 -->
