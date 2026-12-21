## Score tracks ignore recorded level moves
- where: apps/playground/src/blits/course.ts:110 (weighing)
- scenario: Record a level ramp for a voice whose weight reads that level, then open its score track → playback applies the recorded values through Staging, but the score weight stays at the authored level. A patch reading the same level also gets a constant input in the solo trace.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the course samplers bypass playback staging
- confidence: sure

## Score tracks ignore animated subject positions
- where: apps/playground/src/blits/course.ts:110 (weighing)
- scenario: Sample the composition from apps/playground/test/place.test.ts, whose place expression moves subjects through a pointer circle → the track keeps weighing subjects at their original positions while Player moves them before reading. Solo traces have the same discrepancy.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the course samplers never update plotted positions
- confidence: sure

## A zero-weight child makes the score hide a live owner's weight
- where: apps/playground/src/blits/course.ts:139 (weighing)
- scenario: Play a child with an authored weight of 0 under an owner weighted at 0.75 with lanes disabled → the engine reads and records the owner weight before multiplying in the child's zero, but the owner's score track draws zero because its child has no positive final weight. The same problem occurs during a blend while a child is at a zero stop.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: final child weight is used as a proxy for whether the owner was read
- confidence: sure

## Fast forward turns unwrap as backward turns in score traces
- where: apps/playground/src/blits/course.ts:234 (advanceTurn)
- scenario: Use the looping angle-rule function patch from apps/playground/test/course.test.ts with a 25 ms period → at each 60 Hz course frame its forward turn is 240 degrees, which the trace interprets as a backward turn of 120 degrees. The plotted curve moves backward while the authored rotation moves forward.
- evidence: read
- severity: low
- fix:
- size: design
- cause: shortest-arc unwrapping aliases motion above half a turn per frame
- confidence: sure

## Pointer-based stagger previews ignore authored placement
- where: apps/playground/src/blits/stamps.ts:65 (previewScopeOf)
- scenario: Give a three-dot stage a place expression that shifts every dot one column right from time zero, and use the documented pointer signal in a stagger such as s => 100 * around(1)(s) → the grid shows the center delay on the middle dot, but the player plots the moved positions before the stagger reads and gives that delay to the left dot.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the preview plots the grid without applying the composition's place expression
- confidence: sure

## A fixed pointer radius with an inline custom ease exhausts the circle limit
- where: apps/playground/src/blits/pointer.ts:59 (aroundIn)
- scenario: Edit the pointer weight to (s, set) => around(5, { ease: u => u * u })(s, set), using the supported function easing → each evaluation allocates another circle for the same fixed curve until the 129th call throws and the weight falls back to zero. An ordinary grid can hit this across subjects in one pull.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the cache treats every fresh easing closure as a new spatial circle
- confidence: sure

## Average-color tracks use a different underlay from the stage
- where: apps/playground/src/blits/course.ts:179 (tracing)
- scenario: Use the average color rule with a red voice fading in over the blue stage accent → the stage forms a packed color by interpolating red and the accent in OKLab, while the score emits translucent red that is composited against the score lane instead. The visible intermediate colors differ for the same solo and weight.
- evidence: read
- severity: low
- fix:
- size: line
- cause: only blend-mode traces use the stage's packed underlay
- confidence: sure

## Files read

apps/playground/src/blits/both.ts
apps/playground/src/blits/color.ts
apps/playground/src/blits/course.ts
apps/playground/src/blits/flow.ts
apps/playground/src/blits/pointer.ts
apps/playground/src/blits/stagger.ts
apps/playground/src/blits/stamps.ts
apps/playground/src/blits/weight.ts
apps/playground/src/blits/writes.ts
<!-- done: 7 findings, files read: 9 -->
