## A custom clone can replace an array with an ordinary object and pass validation
- where: src/testing/deep.ts:392 (equal)
- scenario: A patch holds a dense sample list such as `{ samples: [1, 2] }`. Its generic prototype-preserving clone copies the list with `Object.assign(Object.create(Object.getPrototypeOf(samples)), samples)`, which typechecks in the clone hook. The clone has the original prototype and index descriptors but no array length or array behavior. The checker puts the clone on the left, skips its length check, and compares its keys against the real array's keys with length removed. It accepts the clone even though `Array.isArray` now returns false and `samples.length` is undefined.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: array handling checks the left operand only
- confidence: sure

## Clone validation misses shared storage split across two buffer wrappers
- where: src/testing/deep.ts:302 (equal), src/testing/deep.ts:207 (shellOf)
- scenario: A patch puts two views of the same bytes in its state, opening one through a new nonempty shared buffer and the other through the second wrapper returned by `structuredClone(buffer)`. A custom clone copies each view into its own new shared buffer. The baseline snapshot itself splits the storage and equality counts one view per wrapper, so both byte comparisons pass. The sharing check also passes because the clone owns its buffers. The checker should reject this clone because a write through one cloned view no longer reaches the other.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: backing storage aliases are tracked by wrapper identity
- confidence: sure

## Files read

src/testing/deep.ts
<!-- done: 2 findings, files read: 1 -->
