## A widthless array mean is packed as a scalar
- where: src/engine/fold/vec/vec.ts:208 (vec)
- scenario: Pass `mean<[number, number]>({ lerp: ([x, y], [a, b], u) => [x + (a - x) * u, y + (b - y) * u] })` as the sole member of `vec([member])`. The result is typed as a pair and both APIs accept the construction. When two voices contribute pairs, the mean calls the scalar vector lerp, which hands the member a number from each pair. Destructuring the first argument throws. The packed overload should require a stored width for the member so it receives both coordinates.
- evidence: read
- severity: medium
- fix: src/engine/fold/mean.ts, src/types/channel.ts
- size: design
- cause: the packed overload accepts array channels whose width the runtime cannot determine
- confidence: sure

## Adding a packed member lets a key retarget bend a discrete slot
- where: src/engine/fold/vec/vecwide.ts:186 (vecWide)
- scenario: Use `vec([last<number>(), quat()])` for an optional pose field. A patch emits successive integer selections in slot 0 while holding the rotation fixed. After sampling that motion, replace it with keys using `from: 'current'` whose first target keeps the current selection. The sampled incoming speed can be nonzero, and all of the new lerp's samples on that slot equal the selection. The derivative test then treats the slot as a continuous axis with slope zero and adds a fractional bend between frames. The selection should stay fixed. The narrow vector registers which slots are discrete, which also protects the case where the endpoints are equal.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: wide lerp omits member discreteness metadata
- confidence: likely

## Files read

src/engine/fold/vec/vec.ts
src/engine/fold/vec/vecwide.ts

<!-- done: 2 findings, files read: 2 -->
