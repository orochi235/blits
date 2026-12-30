## The checker skips real patch reads while advancing steps
- where: src/testing.ts:230 (checkPatch)
- scenario: Check a stateful 100 ms patch whose at throws while setting.timestamp is below 100 ms, with stepMs 10 and steps 30. A mix probing each of those frames hits the error, but the checker substitutes an empty delta until the 300 ms sample and returns no diagnostic. This also skips any kept values at would have initialized before step.
- evidence: read
- severity: medium
- fix: test/values/motion/testing-runs.test.ts
- size: function
- cause: warmup suppresses the callback
- confidence: sure

## Copied keyframe patches bypass the requested step and state checks
- where: src/testing.ts:250 (checkPatch)
- scenario: Spread a keys patch into an object that adds a state factory and a step method that sets state.n from an incrementing counter. This typechecks and the mix runs the step even when it reads built keyframes. The checker takes the own path, never advances either step-comparison run, and reads the wrapper's untouched undefined state for clone and pack checks.
- evidence: read
- severity: medium
- fix: test/values/motion/testing-runs.test.ts
- size: function
- cause: keyed interpolation bypasses callback instrumentation
- confidence: sure

## Private clone validation mistakes fresh record differences for clone mutations
- where: src/testing.ts:367 (checkPatch)
- scenario: A state factory allocates a class with the next private integer ID. Clone faithfully preserves the ID and pack exposes it as a number. The independent baseline has the next ID and passes the visible-state equality test. The checker compares its packed ID against both the original and the faithful clone, reporting a mutation and different packed data.
- evidence: read
- severity: medium
- fix: test/values/motion/testing-deep.test.ts
- size: design
- cause: assumes separate visibly equal states pack alike
- confidence: sure

## A second clone can return unequal, aliased state without a diagnostic
- where: src/testing.ts:532 (checkClone)
- scenario: A patch clone uses an invocation counter and returns a faithful copy on odd calls but returns the live record on even calls. The first checkClone call checks equality and live aliases only for the odd result. The even result shares nothing with the odd deep copy, so the checker accepts it even though using it for a projection exposes the live record to mutation.
- evidence: read
- severity: medium
- fix: test/values/motion/testing-deep.test.ts
- size: function
- cause: repeat clone checked only against the first copy
- confidence: sure

## Packed validation skips a second path to the same object
- where: src/testing.ts:477 (matchesPacked)
- scenario: Pack a class's private primary and secondary points as { primary, secondary }, where both paths point to the same { x: 1 }. A broken unpack restores secondary correctly and leaves primary at { x: 0 }. Validation visits secondary first and marks the source point visited, then skips primary because its source is the same point, so the lost private value passes the round trip check.
- evidence: read
- severity: medium
- fix: test/values/motion/testing-deep.test.ts
- size: function
- cause: traversal memoizes only the source object
- confidence: sure

## Packed validation misses private data added by unpack
- where: src/testing.ts:483 (matchesPacked)
- scenario: A class has a private optional target and packs it as {} when absent or { target: 1 } when present. An unpacker that always sets target to 1 restores the wrong private state for {}. The two baseline encodings have no keys, so comparison accepts the repacked result without inspecting target.
- evidence: read
- severity: medium
- fix: test/values/motion/testing-deep.test.ts
- size: function
- cause: stable fields are checked only in the source-to-result direction
- confidence: sure

## Equivalent nested keep owners make a deterministic step fail the check
- where: src/testing.ts:414 (keepOwners)
- scenario: Let state make { cacheKey: {} } and let step call setting.keep(state.cacheKey, () => 1). Both runs start with equivalent state and land on the same kept value, but the checker compares the two cacheKey objects by identity and reports different step landings. The same comparison can suppress at output checks after those steps.
- evidence: read
- severity: medium
- fix: test/values/motion/testing-runs.test.ts
- size: function
- cause: only the root state is recognized as a per-record owner
- confidence: sure

## Initial-state cloning skips the packed comparison
- where: src/testing.ts:388 (checkPatch)
- scenario: A class starts with a private count of 1, its first step resets that count to 0, and clone always constructs a count of 0. Correct pack and unpack preserve the count. The stepped clone check sees 0 on both sides, while the initial clone check is called without pack and misses the lost 1.
- evidence: read
- severity: medium
- fix: test/values/motion/testing-deep.test.ts
- size: function
- cause: initial clone check omits the packed baseline
- confidence: sure

## An unstable metadata entry hides stable packed Map entries
- where: src/testing.ts:473 (matchesPacked)
- scenario: Pack a class's private count in a Map with a count entry and an incrementing capture entry, as in the existing private-state test's object encoding. A broken unpack that resets count passes because the two reference maps differ at capture and the checker skips the whole map, including its stable count.
- evidence: read
- severity: low
- fix: test/values/motion/testing-deep.test.ts
- size: function
- cause: stability is all-or-nothing for maps
- confidence: sure

## Files read

src/testing.ts

<!-- done: 9 findings, files read: 1 -->
