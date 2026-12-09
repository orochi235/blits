## The pack/unpack round trip can silently lose private state
- where: src/testing.ts:265 (checkPack)
- scenario: Use the private Counter state pattern in test/values/motion/testing-deep.test.ts with a correct clone and pack, but have unpack reconstruct Counter(0) regardless of the saved value. The check accepts the restored Counter because both objects have the same prototype and no own keys, even though playback after restoring reads 0 instead of the saved value.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: round-trip equality only compares visible properties
- confidence: sure

## A pack or clone that changes property descriptors passes the mutation check
- where: src/testing.ts:227 (checkClone)
- scenario: A clone makes a correct copy of a mutable record and accidentally freezes the original before returning. The checker passes because the original still contains the same values. The next step that assigns to the frozen record throws. The same mutation goes unreported in checkPack at line 256.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: mutation comparisons omit descriptor and extensibility checks
- confidence: sure

## A patch with only one serialization hook can pass the checker
- where: src/testing.ts:205 (checkPatch)
- scenario: Create a function patch with an at callback using setting.keep, and provide pack but forget unpack. Both callbacks are optional in PatchOptions and the checker runs at successfully, but it only verifies hook pairing inside the explicit state or step branch. The patch library guide says checkPatch reports one hook without the other.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: hook pairing check is gated on state or step
- confidence: sure

## A fresh motion can pass with a subject its supplied kit rejects
- where: src/testing.ts:165 (checkPatch)
- scenario: Create a spring for a numeric channel with a per-subject target returning either a number or a vector, using a channel typed unknown so either return type typechecks. Check a subject whose target returns a vector against a kit with numeric rest. The compatibility check cannot know the result of the subject callback, and the scratch motion samples without the kit's numeric constraint. The same subject throws on its first mix sample once the kit constraint is applied.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: scratch motion loses channel configuration
- confidence: sure

## The step determinism check ignores state held through setting.keep
- where: src/testing.ts:196 (checkPatch)
- scenario: Adapt the existing keep-from-step-to-at test so step stores a changing closure counter in setting.keep while at always returns a constant. The two steps land on different held values that a later step can read, but the checker compares only the explicit state, which is undefined in the existing pattern.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: run comparison omits per-owner state
- confidence: sure

## The clone comparison accepts views whose backing buffers stop aliasing
- where: src/testing/deep.ts:115 (equal)
- scenario: A patch state holds two overlapping Uint8Array views on the same buffer and clone copies each with Uint8Array.slice(). The checker accepts the clone because the two view byte ranges still match and neither new view shares memory with the original. On replay, writing one view no longer updates the other.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: view snapshots and equality omit backing-buffer relationships
- confidence: sure

## A subject's cross-realm Map can change without detection
- where: src/testing/deep.ts:45 (shellOf)
- scenario: Use the same foreign-realm source as the typed-array test, but pass a Map from that realm, such as a browser iframe's selection map. A patch adds a selection through Map.set. The local instanceof check fails for the foreign Map, so the snapshot has no entries and equality only checks its prototype and own keys. The subject change is missed.
- evidence: read
- severity: low
- fix: —
- size: design
- cause: realm-local brand checks for built-in contents
- confidence: sure

## The default clone check passes class state that loses its methods
- where: src/testing.ts:203 (checkPatch)
- scenario: Use the Counter class from test/values/motion/testing-deep.test.ts as patch state and have at read its value getter. Omit the custom clone. The default clone returns an ordinary object, so checkPatch reports success while a read from copied state sees undefined instead of the Counter value. Patch.clone's documentation explicitly requires a custom clone for class instances.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: the default clone result is discarded
- confidence: sure

## The clone check accepts two shared-buffer wrappers over the same memory
- where: src/testing/deep.ts:214 (sharedIn)
- scenario: Use the SharedArrayBuffer pattern from testing-deep.test.ts in state and supply structuredClone as the custom clone. The returned buffer is a distinct object with matching bytes, so checkPatch passes it. A write to the cloned buffer by a projected step still changes live state because structuredClone preserves the shared memory.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: shared storage is tested only by object identity
- confidence: sure

## setting permits omitting state and host that its return type declares present
- where: src/testing.ts:25 (setting)
- scenario: In a direct at test using a Patch whose state has a required value field, call at with setting<Counter>() and read setting.state.value in the callback. The call typechecks, but state is undefined and the callback throws. A setting with an explicitly required host type has the same problem.
- evidence: read
- severity: low
- fix: —
- size: design
- cause: required return fields have optional inputs and undefined defaults
- confidence: sure

## Files read

src/testing.ts
src/testing/deep.ts

<!-- done: 10 findings, files read: 2 -->
