## checkPatch reports a callable host's fields as missing
- where: src/testing.ts:142 (checkPatch)
- scenario: Give a patch that declares `reads: ['scale']` a host made with `Object.assign(() => {}, { scale: 2 })`. The callback can read `host.scale`, and `playable` accepts that host in the engine, but `checkPatch` reports that it lacks the field.
- evidence: read
- severity: low
- size: line
- cause: host guard excludes functions
- confidence: sure

## checkPatch accepts kept state that history cannot copy
- where: src/testing.ts:252 (checkPatch)
- scenario: In an otherwise deterministic patch, initialize `setting.keep(owner, () => ({ compute: helper }))` from `at`, where `helper` is a stable function. The checker accepts the result and runs its default clone check only on explicit patch state. When a history read copies the subject record, `keptOf` sends the kept value through the engine clone and throws on the function.
- evidence: read
- severity: medium
- size: function
- cause: clone validation omits per-owner state
- confidence: sure

## checkPatch misses clone and pack mutations to state property descriptors
- where: src/testing.ts:294 (checkClone)
- scenario: A custom clone makes an independent copy and freezes its input state, a plain object whose fields are updated by `step`. The checker sees equal field values and reports no mutation. The next live step can throw writing to the frozen source state. The pack mutation check at line 323 has the same gap when a pack hook freezes its input before emitting its fields.
- evidence: read
- severity: medium
- size: line
- cause: mutation check ignores descriptor and extensibility changes
- confidence: sure

## checkPatch accepts unpacked class state that resets private values
- where: src/testing.ts:337 (checkPack)
- scenario: Use a Counter with private `#value` and a public value getter, as in testing-deep.test.ts. Supply a correct custom clone and pack the counter into a number, but have unpack reconstruct a new Counter at zero regardless of the packed value. Both reconstructed objects pass the prototype and own-property comparison, so the checker approves a pack/unpack pair that loses the counter whenever stored state is restored.
- evidence: read
- severity: medium
- size: function
- cause: restored state is compared without its packed data
- confidence: sure

## checkPatch samples motions without the supplied kit's channel configuration
- where: src/testing.ts:204 (checkPatch)
- scenario: Check a spring on a quaternion channel with a subject callback that supplies a three-component rotation, using a patch value type of readonly number[]. Cue-time checks can accept a fresh patch because it has no run with known axes yet. At first read the live motion rejects the three axes against the quaternion space's four. The checker reads the same three axes successfully in its unconfigured scratch motion.
- evidence: read
- severity: medium
- size: function
- cause: channel validation is detached from the motion used to sample the subject
- confidence: sure

## checkPatch executes keyed fallback callbacks that the mix bypasses
- where: src/testing.ts:189 (checkPatch)
- scenario: Check a typed keyed patch with stops and an `at` fallback that throws when called without an interpolator specific to its intended channel. With the kit omitted, checkPatch invokes that fallback and reports its exception. The live mix builds the stops whenever a keyed patch supplies them and reads those stops without calling `at`.
- evidence: read
- severity: low
- size: function
- cause: keyed evaluation is gated on the optional kit
- confidence: sure

## The shared-storage probe writes a transient value into live state
- where: src/testing/deep.ts:345 (sameStorage)
- scenario: Check the SharedArrayBuffer-backed patch state pattern in testing-deep.test.ts while a worker polls its first byte as a flag. An alias check XORs the live byte with 255 before restoring it. A worker can read that transient byte and act on a flag the application never set, and a concurrent ordinary store between the XORs can itself be XORed by the attempted restoration.
- evidence: read
- severity: medium
- size: design
- cause: buffer alias detection modifies shared memory
- confidence: sure

## Deep equality accepts a clone that removes a buffer's resize capability
- where: src/testing/deep.ts:247 (equal)
- scenario: A patch uses a resizable ArrayBuffer to grow a history of samples as needed. Its custom clone copies current bytes into a fixed-length ArrayBuffer of the same size. The checker accepts the result because prototypes and bytes match, but a projected step that grows the copied buffer throws on resize. The snapshot also replaces the original resizable buffer with fixed-length storage, so it cannot preserve that difference for comparison.
- evidence: read
- severity: low
- size: design
- cause: buffer snapshots and comparison omit resize metadata
- confidence: sure

## checkPatch cannot see changes inside a subject's weak collections
- where: src/testing/deep.ts:153 (shellOf)
- scenario: A subject owns a WeakMap keyed by its child objects, and a patch increments a child's stored counter as it reads the subject. Snapshot replaces the map with a new empty WeakMap. Equality compares only the prototype and own properties, so the checker reports no subject mutation even though later code sees the changed counter.
- evidence: read
- severity: low
- size: design
- cause: opaque weak collections are treated as empty comparable shells
- confidence: sure

## checkPatch misses mutations to properties on a subject's callback
- where: src/testing/deep.ts:179 (snapshot)
- scenario: Adapt the supported subject shape with an `onHit` function in testing.test.ts by attaching a numeric counter via `Object.assign(onHit, { count: 0 })`. A patch increments `subject.onHit.count` from `at`. The snapshot retains the same function reference and equality compares function identity only, so the mutated counter appears unchanged to the checker.
- evidence: read
- severity: low
- size: design
- cause: functions' own properties are excluded from snapshots and equality
- confidence: sure

## Files read

src/refuse.ts
src/shared.ts
src/testing.ts
src/testing/deep.ts
src/warn.ts

<!-- done: 10 findings, files read: 5 -->
