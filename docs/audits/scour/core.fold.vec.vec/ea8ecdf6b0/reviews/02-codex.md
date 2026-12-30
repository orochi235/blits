## A wide vector's lane fold ignores a customized angle scale
- where: src/engine/fold/vec/vecwide.ts:208 (vecWide)
- scenario: Create `heading = angle()`, set `heading.scale = (v, w) => v * w * w`, then build `vec([heading, quat()])`. Cue a keys patch writing `[80, 0, 0, 0, 1]` at weight 0.5. The wide lane fold produces a heading of 40, while the vector's general fold calls the supplied scale and produces 20. The repository already exercises this kind of scale customization in the repeated-vector member test.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/vecwide.ts
- size: line
- cause: angle geometry used as proof of stock arithmetic
- confidence: sure

## A conditional replacement member can silently shrink the vector
- where: src/engine/fold/vec/vec.ts:185 (vec)
- scenario: Choose `const xy = snap ? last<[number, number]>() : vec(2, sum())` for a two-coordinate field and construct `vec([xy, sum()] as const)`. The call typechecks because the union does not extend `Replacement` as a whole. With snapping on, `merge([1, 2, 3], [4, 5, 6])` returns `[4, 7]`: the tuple replacement is treated as one scalar, and the sum reads the second coordinate instead of the third. The declaration should reject the bare replacement branch and require a width via `vec(2, last<number>())`.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/vec.ts
- size: design
- cause: replacement width guard misses union members
- confidence: sure

## Files read

src/engine/fold/vec/vec.ts
src/engine/fold/vec/vecwide.ts

<!-- done: 2 findings, files read: 2 -->
