## Phase-zero checks can miss a patch's nondeterministic `keep` initialization
- where: src/testing.ts:261 (checkPatch)
- scenario: A duration-zero patch initializes `s.keep(owner, () => ({ n: ++sequence, sampled: false }))`. The first probe marks its record sampled and returns 0. Later probes return the kept `n`. Both test runs only take the first probe. Their pre-read states and deltas match, and the two counters are independent objects, so the checker misses the different value later probes will return.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: compares pre-read state and output without comparing the kept data produced by the read
- confidence: sure

## Unpack can overwrite shared packed data without a diagnostic
- where: src/testing.ts:422 (checkPack)
- scenario: A patch packs a value and a version byte in a fresh shared buffer. Its unpack uses the version to decode the value, then clears the header as part of consuming the input. If the two version codes currently decode this value identically, both restored records and both repacked buffers compare equal. The retained page has still lost its version byte and can no longer be read correctly by a consumer that distinguishes the two formats.
- evidence: read
- severity: low
- fix:
- size: function
- cause: compares restored values without checking writes to shared packed storage
- confidence: sure

## Declared channels exposed by class getters are omitted from delta comparison
- where: src/testing.ts:244 (checkPatch)
- scenario: A patch with `writes: ['x']` returns an instance of a class whose prototype getter `x` returns a different number each read. The fold reads `delta.x` and sees different values. The checker snapshots only own and enumerable inherited properties, so the getter is never compared. A throwing getter on that declared channel is also missed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: enumerates delta properties instead of reading the declared channels
- confidence: sure

## State first populated by at escapes clone and serialization checks
- where: src/testing.ts:296 (checkPatch)
- scenario: A function patch initializes state to `{}` and lazily installs a helper function on that object on the first `at()`, returning a constant numeric delta. With no custom clone the history snapshot of the sampled state throws, but the checker clones a separate record from `run()` that has never gone through `at()`.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: validates before the sample callback can populate state
- confidence: sure

## Clone and pack can replace a live state reference without being reported
- where: src/testing.ts:364 (packState), src/testing.ts:377 (checkClone)
- scenario: A hook replaces `state.position` with `{ ...state.position }` before returning otherwise correct data. A step that keyed a cache by the original position object loses that association. The mutation check uses structural equality and reports no change. The subject checks already compare snapshots with original object identities.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: hook mutation checks omit snapshot origins
- confidence: sure

## A clone or unpack can freeze writable state and still pass
- where: src/testing.ts:381 (checkClone), src/testing.ts:434 (checkPack)
- scenario: A patch starts with a writable `{ count: 0 }`, advances it using `state.count++`, and clones with `state => Object.freeze({ ...state })`. The live patch works but the next strict-mode step on the copied record throws. The checker sees matching data and independent objects and accepts the clone. Unpacking a numeric count into a frozen object passes for the same reason.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: clone equivalence ignores extensibility and writable descriptors
- confidence: sure

## A fixed-length clone can pass for a length-tracking view
- where: src/testing/deep.ts:286 (equal)
- scenario: Extend the existing resizable-buffer state tests with a state holding a length-tracking `new Uint8Array(buffer)`. A custom clone creates a resizable copy of the same capacity and returns `new Uint8Array(copiedBuffer, 0, view.length)`. The checker accepts it because current geometry and buffer bytes match. Growing the copied buffer later leaves the cloned view at the old length, whereas the original view follows growth.
- evidence: read
- severity: low
- fix: src/testing/deep.ts
- size: design
- cause: current view geometry does not encode length tracking
- confidence: sure

## A temporarily out-of-bounds DataView aborts the checker before the patch runs
- where: src/testing/deep.ts:125 (viewOf)
- scenario: Use a subject with a resizable buffer and a fixed DataView into its tail, as a variant of the buffer and DataView exercises in `test/values/motion/testing-deep.test.ts`. Shrink the buffer before calling `checkPatch`, with the patch only reading the subject's ID. Reading the view's native byte offset or length throws while taking the initial subject snapshot. The read-only patch never runs.
- evidence: read
- severity: low
- fix: src/testing/deep.ts
- size: design
- cause: snapshot assumes a DataView's native geometry accessors always succeed
- confidence: sure

## Shared state behind two keep owners passes even though history splits it
- where: src/testing.ts:280 (checkKept)
- scenario: Each record builds one mutable position and keeps it under one owner. A second owner keeps `{ position }` so one helper can update the same object that another reads. The checker clones each value independently and sees no sharing across records. History also clones each kept value independently, so after a read back the two owners see different positions and an update through one is invisible through the other.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: clone validation ignores alias relationships between kept entries
- confidence: sure

## Distinct zero-length wrappers over growable shared storage are treated as independent
- where: src/testing/deep.ts:415 (sameStorage)
- scenario: Start with a zero-length growable SharedArrayBuffer, a variant of the growable-buffer test in `test/values/motion/testing-deep.test.ts`. A patch's clone returns `structuredClone(state)`. The check accepts the distinct wrapper because there is no byte to probe. Growing the cloned buffer later also grows the live one, violating the required independence.
- evidence: read
- severity: low
- fix: src/testing/deep.ts
- size: design
- cause: alias probe only recognizes populated shared buffers
- confidence: sure

## Files read

src/refuse.ts
src/shared.ts
src/testing.ts
src/testing/deep.ts
src/warn.ts
<!-- done: 10 findings, files read: 5 -->
