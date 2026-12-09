## A zero-stiffness spring still evaluates its ignored target
- where: src/values/motion/motion.ts:193 (SpringShape constructor)
- scenario: Configure a spring with `from: s => s.position`, `to: s => destinations.get(s.id)!.x`, and `stiffness: 0`. A subject with a current position and no destination should coast from its position. The constructor still registers the destination callback as the initial target, so `Motions.fresh` calls it and the first probe throws before `SpringShape.aim` can discard the target. The documented exception is when `from` is omitted and `to` supplies the starting value.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the initial target is resolved before dispatch to the coast or drift law
- confidence: sure

## An unbounded glide silently discards edge options
- where: src/values/motion/motion.ts:420 (glide)
- scenario: `glide('x', { from: 0, edge: 'stop', stiffness: 250 })` typechecks and validates both options, but with no bounds the factory emits a plain coast and drops both settings from its motion metadata. The options describe behavior at an edge and should require bounds in the declared options type.
- evidence: read
- severity: low
- fix: src/types/motion.ts
- size: design
- cause: bounded-only fields are available on unbounded options
- confidence: sure

## The glide factory documents the wrong stopping distance for speed settling
- where: src/values/motion/motion.ts:384 (glide)
- scenario: Use an unbounded glide starting at 0 with velocity 100, ms 1000, settle 20, and settleOn: 'speed'. The factory's documented stopping distance predicts 100 units, but the glide stops after 80 units when speed reaches 20. The stated stopping distance applies to the coast's asymptote, and the factory documentation needs to account for the supported speed-settling option.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the factory documentation gives only the coast asymptote
- confidence: sure

## Files read
src/values/motion/motion.ts

<!-- done: 3 findings, files read: 1 -->
