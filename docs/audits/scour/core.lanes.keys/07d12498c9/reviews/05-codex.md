## Constant-weight keys bypass the fold for vectors that mix angle and non-additive axes
- where: src/engine/lanes/keys/keyfill.ts:139 (unplain)
- scenario: Use `vec([angle(), mul()])` with a keys voice that reaches two subjects and contributes `[40, 2]` at weight 0.5. After both subjects are on a busy lane, the fill writes `[40, 2]` because the presence of an angle sends the entire vector through numeric folding with op `own`, whose numeric fallback returns the input. The channel's own fold gives `[20, 1.5]` from rest and composes with contributions already in the pose.
- evidence: read
- severity: medium
- size: line
- cause: angle metadata is treated as proof that all axes add
- confidence: sure

## Crowded vector keys replace the channel's interpolation with straight interpolation
- where: src/engine/lanes/keys/keyrows.ts:89 (KeyRows.add)
- where: src/engine/lanes/keys/fill.ts:457 (foldKeys)
- scenario: Take a `sum()` channel, give its writable `lerp` method a quadratic interpolation, and pass it to `vec(2, axis)`. Cue keys from `[0, 0]` to `[8, 8]` for one named subject and probe at the midpoint after the crowd wakes. The packed crowd returns `[4, 4]` while the vector's interpolator returns `[2, 2]`. For the same vector, a patch also writing an angle channel falls back to `foldKeys` and still interpolates the vector linearly.
- evidence: read
- severity: low
- fix: src/engine/fold/vec/vec.ts, src/engine/lanes/qualify.ts
- size: design
- cause: straight fold metadata is reused as evidence of straight interpolation
- confidence: likely

## Files read
src/engine/lanes/keys/fill.ts
src/engine/lanes/keys/keyfill.ts
src/engine/lanes/keys/keyrows.ts
src/engine/lanes/keys/moved.ts

<!-- done: 2 findings, files read: 4 -->
