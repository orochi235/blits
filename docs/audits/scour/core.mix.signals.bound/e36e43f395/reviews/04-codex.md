## A laned around signal misses position changes in its source mix
- where: src/engine/mix/signals/around.ts:19 (eachBall)
- scenario: Cue a receiver mix with a source mix's around signal, as in the cross-mix around test, and settle the receiver onto lanes. Move a shared subject from the center to outside the ball with source.put, then probe the receiver again at the same time. The general path reads 0 from the source's new position, while the laned receiver reuses its old weight. Its dependency tracks the ball fields, and source.put invalidates only the source's lanes.
- evidence: read
- severity: medium
- fix: src/engine/lanes/qualify.ts, src/engine/lanes/lanes.ts, src/engine/mix/plot.ts
- size: design
- cause: lane dependency omits the source position revision
- confidence: sure

## A projected frame can consult the same finder repeatedly
- where: src/engine/mix/signals/bound.ts:204 (inBound)
- scenario: Use the finder pattern in bound-state.test.ts that writes index 0 and returns 1 on its first call and 0 thereafter. Make a projection at the mix's current time before any live probe and probe subject 0 twice through that projection. The projection calls find on each probe, so the subject loses the voice on the second read. A fresh live frame keeps the same membership on both reads, as the once-per-frame Finder contract specifies.
- evidence: read
- severity: medium
- size: function
- cause: projection bypasses frame-local finder caching
- confidence: sure

## An around ball with a find method becomes a finder when cued
- where: src/engine/mix/signals/bound.ts:101 (confine)
- scenario: Pass a spatial object with x = 0, r = 2 and a find method returning an empty result to mix.around. It satisfies Ball structurally. A subject plotted at the center reads 1 from the signal, but a voice weighted by that signal clips the subject out because Bound classifies the carried ball as a Finder. The implicit bound should use the geometry the around signal reads.
- evidence: read
- severity: low
- size: function
- cause: implicit ball is reclassified by object shape
- confidence: sure

## A nested live probe can read the enclosing projection's spatial indices
- where: src/engine/mix/signals/around.ts:81 (around)
- scenario: Use a history-enabled mix with a plotted subject and a voice weighted by a combinator over around. Drop the subject while keeping the plot array, then read a projection from before the drop. If a projected patch reads that subject through the live mix's probe, the live around read takes the historical view from reading.copies, where the dropped subject still has its index. The same live probe outside the projection finds no index and reads 0. A combinator keeps the live read from being clipped first by an implicit bound.
- evidence: read
- severity: medium
- fix: src/engine/mix/probe.ts, src/engine/history/tape/project.ts
- size: function
- cause: projection spatial context leaks into nested live reads
- confidence: likely

## Around's documented zero at the radius disagrees with jump-start easing
- where: src/engine/mix/signals/around.ts:103 (around)
- scenario: Plot a point at x = 2 on one axis and use around({ x: 0, r: 2 }, { ease: { steps: 1, jump: 'start' } }), the hard-edged weight suggested by checkWithin. The signal returns 1 on the boundary and 0 just beyond it, although the around reference promises 0 at r. Callers relying on the reference get a fully weighted subject at the cutoff. Document the inclusive edge and how easing determines its value to preserve the hard-edged behavior.
- evidence: read
- severity: low
- fix: src/types/mix.ts
- size: line
- cause: documentation omits easing's effect at the inclusive edge
- confidence: sure

## Files read

src/engine/mix/signals/around.ts
src/engine/mix/signals/bound.ts

<!-- done: 5 findings, files read: 2 -->
