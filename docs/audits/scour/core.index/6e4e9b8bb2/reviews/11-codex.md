## Naming a layered cue erases its first layer's distinct name
- where: src/show.ts:217 (playKind)
- scenario: A kind returns layers named `body` and `glow` and the show names their combined cue `intro`. A later cue anchored `{ after: 'body' }` stays pending because the first layer loses its name. Swapping the layer order lets the same anchor resolve. The separate boundary can carry `intro` while both distinct layer names remain available.
- evidence: read
- severity: medium
- size: line
- cause: unconditional deletion of the first layer's name
- confidence: sure

## The patch checker accepts an unpacker that loses packed private state
- where: src/testing.ts:336 (checkPack)
- scenario: Extend the private-field Counter example in test/values/motion/testing-deep.test.ts with a correct clone, a packer returning the counter's value, and an unpacker always returning `new Counter(0)`. A state holding 1 restores as 0 after paging. The checker passes because both Counter instances have the same prototype and own properties. It already uses the custom packer to compare private fields for clone and can make the same comparison after unpack.
- evidence: read
- severity: medium
- size: function
- cause: unpack verification only compares publicly visible object structure
- confidence: sure

## State mutations made by a throwing clone or packer are missed
- where: src/testing.ts:292 (checkClone), src/testing.ts:321 (checkPack)
- scenario: A counter's custom clone or pack increments the source's count and then throws, for example when copying a nested item fails. The checker reports the exception alone and skips comparing the source with its snapshot. The same source mutation is reported if the callback returns normally.
- evidence: read
- severity: low
- size: line
- cause: failed-callback return precedes source comparison
- confidence: sure

## The patch checker misses kept state that history cannot copy
- where: src/testing.ts:211 (checkPatch)
- scenario: Adapt the README's patch check to a stateless patch that uses the documented `setting.keep` API to cache `{ sample: () => 1 }` and returns the result of `sample()` from every read. The checker passes because both delta sequences contain only the number 1. History calls its default clone on the kept value in `keptOf` and throws on the function. The checker validates the default clone for explicit patch state but never for state registered through keep.
- evidence: read
- severity: low
- size: function
- cause: clone validation omits values registered through keep
- confidence: sure

## Checking shared-buffer aliasing temporarily corrupts bytes visible to workers
- where: src/testing/deep.ts:351 (sameStorage)
- scenario: Use the SharedArrayBuffer-backed patch state exercised in test/values/motion/testing-deep.test.ts with a worker reading its first byte. When the checker compares the original and the wrapper returned by structuredClone, its XOR probe changes live shared memory. A simultaneous atomic read can see 238 in place of 17, even though neither the patch nor the worker wrote that value.
- evidence: read
- severity: low
- size: design
- cause: alias detection writes to the live shared backing store
- confidence: sure

## The motion checker reads fresh subjects without the requested kit's channel space
- where: src/testing.ts:203 (checkPatch)
- scenario: Use the quaternion kit from test/values/motion/testing.test.ts with a tween whose source and target both come from a three-axis pose. `tween<Part, Rotation, number[]>` accepts the quaternion channel key, since ChannelFor verifies array values without checking their width. With a fresh patch the kit precheck has no sampled width. The checker then initializes a plain motion scratch with three axes and passes. The live mix configures the quaternion space before sampling and rejects that same subject at `Motions.size`.
- evidence: read
- severity: low
- size: function
- cause: channel configuration is applied to neither the scratch motion nor its fresh subject
- confidence: sure

## Show validation rejects explicitly absent fields on typed cues
- where: src/show.ts:117 (known)
- scenario: Build a typed cue `{ kind: undefined, active: { kind: 'idle' } }`, as when adapting a row with an optional kind into an arc. TypeScript accepts it as an ArcCue. The classifier also selects the arc branch, then the key check throws because it sees the own `kind` property. The same Show succeeds after a JSON round trip, which omits that undefined property.
- evidence: read
- severity: low
- size: line
- cause: cue key checks treat explicit undefined as a supplied option
- confidence: sure

## Mutation of a function-valued subject field escapes the patch checker
- where: src/testing/deep.ts:179 (snapshot), src/testing/deep.ts:224 (equal)
- scenario: Extend the callable subject field exercised in test/values/motion/testing.test.ts to a measurement function with a call count, made with `Object.assign(measure, { calls: 0 })`. A patch increments `subject.measure.calls` and always returns the same delta. The checker reports no mutation because the snapshot keeps the original function and equality skips its properties. The subject's count changes on every probe.
- evidence: read
- severity: low
- size: design
- cause: functions are treated as opaque values even when they hold mutable properties
- confidence: sure

## Files read

src/gpu.ts
src/index.ts
src/lean.ts
src/shared.ts
src/show.ts
src/testing.ts
src/testing/deep.ts
src/types.ts
src/warn.ts

<!-- done: 8 findings, files read: 9 -->
