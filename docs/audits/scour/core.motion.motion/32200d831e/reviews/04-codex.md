## Unbounded glides silently discard their edge and stiffness options
- where: src/values/motion/motion.ts:398 (glide)
- scenario: A caller builds a glide with `from: 0, edge: 'stop', stiffness: 300` and omits bounds, for example when an optional scrolling range has yet to be supplied. This typechecks and both options are accepted and validated, but the factory selects the unbounded coast and omits both options from its motion spec. The options type should tie edge behavior and spring-back stiffness to a supplied range so this configuration cannot silently lose them.
- evidence: read
- severity: low
- fix: src/types/motion.ts
- size: design
- cause: edge-only options belong to the unbounded variant too
- confidence: sure

## A reflecting glide can calculate the wrong rest point after 256 bounces
- where: src/values/motion/motion.ts:250 (GlideShape.aim)
- scenario: Glide from 0 at 1000 units/s with `ms: 325`, `bounds: [0, 1.2]` and `edge: { reflect: 1 }`. Friction allows 325 units of travel. A full-speed reflection should let it cover 270 widths and approach 1.0, but the rest calculation stops after 256 widths at 0, while the glide still has about 55 units/s of speed. The finite-time evaluator also stops there.
- evidence: read
- severity: low
- fix: src/values/motion/laws/closed.ts
- size: function
- cause: fixed reflection limit substitutes a wall for the true rest point
- confidence: sure

## Exposed spring and glide metadata can diverge from the configured law
- where: src/values/motion/motion.ts:195 (SpringShape.spec), src/values/motion/motion.ts:224 (GlideShape.spec)
- scenario: An inspector reads a patch's public `motion` data and, after narrowing to a spring, assigns it to a mutable `{ stiffness: number }` for a preview. TypeScript permits the structural assignment without a cast. Updating that preview from 170 to 300 changes what subsequent metadata readers see, while the solver still uses 170. A glide's time constant and nested reflect coefficient can diverge the same way. Reading a patch's metadata should leave its reported constants consistent with its samples.
- evidence: read
- severity: low
- fix:
- size: function
- cause: shared mutable metadata returned beside separate solver constants
- confidence: sure

## Files read

src/values/motion/motion.ts

<!-- done: 3 findings, files read: 1 -->
