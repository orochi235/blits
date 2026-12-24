## Subject mutation checks report edits to callback code
- where: src/testing/deep.ts:245 (snapshot), src/testing/deep.ts:389 (equal)
- scenario: A subject supplies a callback with a helper method, like the callable with `overshoot` in testing-deep.test.ts. A patch replaces that helper with another function while leaving the callback and its data alone. The origins snapshot copies the helper and the comparison rejects its replacement, so checkPatch reports a subject mutation. The callback decision explicitly excludes method swaps and class statics.
- evidence: read
- severity: medium
- size: function
- cause: origins comparison treats every callable property as data
- confidence: sure

## State comparisons lose changes to callback data without an origins map
- where: src/testing/deep.ts:224 (snapshot), src/testing/deep.ts:310 (equal)
- scenario: A custom clone creates a fresh callback with a writable count, as in the callback-state tests, and a patch increments the count along one of the two evaluation paths compared by checkPatch. The saved state still points to the live callback, and equality short-circuits on callable identity. Callback count is state and should be captured for the comparison.
- evidence: read
- severity: medium
- size: design
- cause: ordinary snapshots retain live callable data by reference
- confidence: sure

## Equality can miss a split alias below a shared object
- where: src/testing/deep.ts:323 (equal)
- scenario: Compare two records that both contain the same frozen settings wrapper around an ordinary array. The first record also references that array directly, while the second directly references a separate equal array. Equality skips the shared wrapper and accepts the records even though only the first has two paths to one array.
- evidence: read
- severity: low
- size: line
- cause: identity shortcut bypasses descendant pairing
- confidence: sure

## A buffer used by one view per side is counted as multiply referenced
- where: src/testing/deep.ts:281 (equal)
- scenario: Compare two records with a single view each, taken at different offsets into the same pool buffer, where both regions hold the same bytes. Counting both sides in one map makes the buffer appear twice within the compared graphs and forces an offset match. The lone-view comparison should accept either region by bytes, just as with identical regions on separate buffers.
- evidence: read
- severity: low
- size: function
- cause: view counts combine left and right graphs
- confidence: sure

## An independent worker write can make two shared buffers look aliased
- where: src/testing/deep.ts:513 (sameStorage)
- scenario: A patch clones a worker-owned byte buffer into a distinct SharedArrayBuffer and the first byte initially holds zero in both. The first probe changes only the copy's byte to 255. If the worker independently publishes 255 in the source between the two source loads, the checker reports that the clone shares storage. One matching observation can occur without aliasing even when the probe restores the copy correctly.
- evidence: read
- severity: low
- size: design
- cause: a single coincident byte transition is accepted as proof of aliasing
- confidence: sure

## Files read

src/testing/deep.ts

<!-- done: 5 findings, files read: 1 -->
