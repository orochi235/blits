## A reflecting glide computes the wrong rest point in a narrow range
- where: src/values/motion/motion.ts:250 (GlideShape.aim)
- scenario: Start at 0 with velocity 1001, ms 325, bounds [0, 1], and edge { reflect: 1 }. With full reflection the coast travels 325.325 units in total, which folds back to about 0.675. The rest calculation runs the collision walk at Infinity, hits its 256-bounce cap, and sets the target to 0. The sample also stops at that cap while it still has speed.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/closed.ts
- size: design
- cause: fixed bounce cap used for both sampling and terminal position
- confidence: sure

## Unbounded glides silently discard edge and stiffness options
- where: src/values/motion/motion.ts:413 (glide)
- scenario: A caller can configure edge: 'stop' and stiffness: 80 while omitting bounds, for example when an optional scroll range is unavailable. The constructor parses and validates both options, then builds an unbounded coast whose behavior and public motion metadata ignore them. The option type should require bounds when either edge-only setting is supplied.
- evidence: read
- severity: low
- fix: src/types/motion.ts
- size: design
- cause: bounded and unbounded glides share the same options shape
- confidence: sure

## Files read

src/values/motion/motion.ts

<!-- done: 2 findings, files read: 1 -->
