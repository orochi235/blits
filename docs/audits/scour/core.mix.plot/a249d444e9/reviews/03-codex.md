## describe drops placement fields supplied by class instances
- where: src/engine/mix/describe.ts:11 (copy)
- scenario: Pass an instance with a prototype getter `get start() { return 100 }` as a cue's `anchor`. Its type satisfies `Placement`, and placement validation and timing read the getter, so the voice starts at host time 100. The outline reports `anchor: {}` because the getter is absent from `Object.entries`. The snapshot should include the placement the mix actually reads, including fields on nested anchors and queries.
- evidence: read
- severity: low
- fix:
- size: function
- cause: placement copying assumes own enumerable fields
- confidence: sure

## A first plot clips around weights that read another mix's positions
- where: src/engine/mix/plot.ts:61 (placesOf)
- scenario: Plot a shared subject at the center of a ball in mix A, then cue a voice in mix B with `weight: A.around(ball)`. B initially has no positions, so the voice reads the signal at full weight. Plot the subject outside the ball in B and sync again. The first plot retroactively gives the voice a bound that tests B's positions, so it clips the signal to zero even though A's signal still reads 1 for the subject.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/around.ts, src/engine/mix/signals/bound.ts
- size: function
- cause: automatic bounds lose the positioning mix
- confidence: sure

## place gives new subjects positions from unused plot capacity
- where: src/engine/mix/plot.ts:50 (place)
- scenario: Plot one subject with a zero-initialized `Float64Array(4)` and then use `place` to get an index for a second subject. The second subject is past the plotted list, but the general path reads its unused pair of zeros as a position and an `around` ball centered there weighs it at 1. The documented contract gives an appended subject no position until the host supplies one.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts, src/engine/mix/signals/around.ts, src/values/geometry/grid.ts
- size: design
- cause: buffer capacity doubles as position presence
- confidence: sure

## describe walks unrelated metadata attached to a placement
- where: src/engine/mix/describe.ts:11 (copy)
- scenario: Pass a placement variable containing `start: 100` and an extra enumerable reference to a scene object with a parent-child cycle. The variable satisfies `Placement` and the cue reads its start normally, but `describe()` recurses into the metadata and throws a stack overflow. The outline should read the supported placement fields and remain plain data.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unrestricted recursion through placement metadata
- confidence: sure

## Files read
src/engine/mix/describe.ts
src/engine/mix/plot.ts

<!-- done: 4 findings, files read: 2 -->
