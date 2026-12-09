## An unbounded glide silently ignores an explicit edge policy and spring stiffness
- where: src/values/motion/motion.ts:410 (glide)
- scenario: Configure a fling with `glide('x', { from: 0, velocity: 300, edge: 'stop', stiffness: 500 })` and omit `bounds` → both options are accepted and validated but the constructor installs the same coast law and metadata as if neither were supplied. The unbounded options type should refuse edge-only fields so a missing bounds setting cannot silently disable them.
- evidence: read
- severity: low
- fix: src/types/motion.ts
- size: design
- cause: bounded and unbounded glides share an options type
- confidence: sure

## A zero-stiffness spring still takes its channel kind from an unused target
- where: src/values/motion/motion.ts:193 (SpringShape constructor)
- scenario: Cue `spring<Part, Pose, number | number[]>('x', { from: 10, to: [20], velocity: 30, stiffness: 0 })` on a numeric `x` channel → `scalarEvery()` classifies the spring as vector from its one-axis target, and `Motions.checkChannel` rejects it. The zero-stiffness law ignores the target in its arithmetic and should take the kind from the scalar start when `from` is supplied.
- evidence: read
- severity: low
- size: line
- cause: target kind comes from the configured goal even for a coast or drift
- confidence: sure

## An undamped drift advertises speed settling even though it never slows
- where: src/values/motion/motion.ts:375 (spring)
- scenario: Create a spring with `from: 0, to: 0, velocity: 10, stiffness: 0, damping: 0, settleOn: 'speed'` → `motion.settleOn` reports a coast that lands when slow, but `springLaw` installs `DRIFT` and the subject keeps moving at 10 units per second. Data consumers are promised the effective motion constants and should not see a settling policy the law never uses.
- evidence: read
- severity: low
- size: line
- cause: metadata uses the requested mode without checking the selected law
- confidence: sure

## Files read

src/values/motion/motion.ts

<!-- done: 3 findings, files read: 1 -->
