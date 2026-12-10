## checkPatch rejects callable hosts that cue accepts
- where: src/testing.ts:142 (checkPatch)
- scenario: Give a patch with reads: ['scale'] a callable host made with Object.assign(() => {}, { scale: 2 }). checkPatch reports that host.scale is missing, but cue accepts the same host and the patch can read scale.
- evidence: read
- severity: medium
- size: line
- cause: host check excludes functions
- confidence: sure

## checkPatch samples motions without applying the supplied channel
- where: src/testing.ts:204 (checkPatch)
- scenario: Use spring<Part, { q: [number, number, number, number] }, number[]>('q', { from: [1, 0, 0] }) with a quat() kit. The initial compatibility check has no subject dimensions yet. The fresh Motions used by checkPatch accepts three axes, whereas the cued motion rejects the vector when it checks the quaternion space on first play.
- evidence: read
- severity: medium
- size: function
- cause: scratch motion never receives the channel configuration
- confidence: sure

## checkPatch can miss a pack hook that mutates its state
- where: src/testing.ts:303 (checkClone)
- scenario: A state-only patch starts with [2, 1], clones with slice(), packs by sorting the supplied array in place, and unpacks the sorted data. The clone check sorts the live test state before checkPack captures its baseline. The later pack sees an already sorted array and checkPatch returns no mutation or round-trip diagnostic.
- evidence: read
- severity: medium
- size: function
- cause: clone serialization mutates the later pack check's baseline
- confidence: sure

## A shared-buffer check writes to storage that workers can see
- where: src/testing/deep.ts:351 (sameStorage)
- scenario: Use the supported shared-buffer state with a ready flag in byte zero, and run checkPatch while a worker polls that flag with Atomics.load. The worker can read the inverted flag during the alias test. If it writes a new flag during that window, the final XOR can corrupt that write.
- evidence: read
- severity: medium
- size: design
- cause: alias detection mutates live shared bytes
- confidence: sure

## checkPatch misses private state lost by unpack
- where: src/testing.ts:337 (checkPack)
- scenario: Use the private Counter pattern from test/values/motion/testing-deep.test.ts, with state starting at 1, a correct custom clone, pack returning the counter value, and a broken unpack always constructing Counter(0). checkPatch compares instances with the same prototype and no own fields, so it accepts the round trip even though restoring the record changes the counter from 1 to 0.
- evidence: read
- severity: medium
- size: function
- cause: round-trip comparison ignores packed representations of the restored state
- confidence: sure

## checkPatch misses kept values that the mix cannot clone
- where: src/testing.ts:237 (checkPatch)
- scenario: A patch uses the documented setting.keep in at() to initialize an object containing a function and reads a number from it for its delta. The repeated deltas agree and checkPatch reports no problems. A historical read that copies the kept record takes the value through clone, where structuredClone refuses the function. An explicit patch.clone cannot fix this because the mix clones kept entries separately.
- evidence: read
- severity: medium
- size: function
- cause: clone checks cover only explicit patch state
- confidence: sure

## checkPatch accepts step runs that initialize kept owners in different orders
- where: src/testing.ts:245 (checkPatch)
- scenario: A nondeterministic step initializes two fixed owners in opposite orders on different runs, keeping 1 for the first owner and 2 for the second owner by identity in both cases. checkPatch reorders the second run's values to match the first run's owners and reports no divergence. History stores kept entries in initializer order and restores them positionally, so replaying with the opposite order swaps the owners' values.
- evidence: read
- severity: medium
- size: line
- cause: owner comparison discards initialization order
- confidence: sure

## checkPatch can compare deltas from different valid starting states
- where: src/testing.ts:234 (checkPatch)
- scenario: Extend the incrementing id initializer accepted in test/values/motion/testing-runs.test.ts so at() returns its state.id on a channel. The callback is deterministic for a given state, but the two checkPatch reads start from different ids and it reports a different delta for the same phase, subject and state.
- evidence: read
- severity: medium
- size: function
- cause: delta comparison never checks whether inputs have equal state
- confidence: sure

## Custom clones can share mutable callable state without a diagnostic
- where: src/testing/deep.ts:376 (sharedIn)
- scenario: A patch uses a custom clone as documented for function-valued state. Its state has a callable made with Object.assign(() => 1, { count: 0 }), at() reads the count, and step increments it. A shallow clone retains the same callable and checkPatch approves it. Stepping the copied state changes the original's count because sharedIn skips functions even when they have mutable own data.
- evidence: read
- severity: medium
- size: function
- cause: shared reference traversal excludes functions
- confidence: sure

## checkPatch accepts packed data that shares bytes with live state
- where: src/testing.ts:327 (checkPack)
- scenario: A patch keeps its counter in a shared typed array, uses a correct independent clone, packs the original view, and unpacks by copying the view's current bytes into a new shared buffer. checkPatch immediately unpacks and sees independent, equal states. A history store that uses structuredClone still holds a view into the live buffer, so later stepping the counter changes what the saved record restores.
- evidence: read
- severity: medium
- size: function
- cause: alias check starts after unpack and omits the stored representation
- confidence: sure

## Frozen class instances can still share mutable private state
- where: src/testing/deep.ts:331 (inert)
- scenario: Wrap the private Counter pattern from test/values/motion/testing-deep.test.ts in an object, freeze the Counter, and give it a method that increments its private field. A shallow clone of the wrapper shares the Counter. The comparison passes even with a pack hook that reads the private value, because both wrappers have the same value until one increments it, and the alias check treats the frozen instance as inert.
- evidence: read
- severity: medium
- size: design
- cause: frozen own properties are mistaken for immutable instance state
- confidence: sure

## Files read

src/refuse.ts
src/shared.ts
src/testing.ts
src/testing/deep.ts
src/warn.ts

<!-- done: 11 findings, files read: 5 -->
