## An explicit show freeze removes a motion cue’s length limit
- where: src/show.ts:208 (playKind)
- scenario: A show cues a spring with `length: 100, freeze: 'after'`. The show drops its scheduled end, but the motion voice ignores freeze and can continue moving past 100 ms. The same spring under an owner with inherited `freeze: 'after'` keeps the 100 ms cap.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: placement uses the explicit freeze even when the engine ignores it for motions
- confidence: sure

## A kind cue’s explicit undefined arc fields fail runtime validation
- where: src/show.ts:116 (known)
- scenario: A typed `KindCue` assembled as `{ kind: 'intro', enter: undefined }` is accepted by the repository’s TypeScript configuration and serializes to `{"kind":"intro"}`. Playing the object throws over `enter`, while playing its JSON round-trip succeeds.
- evidence: read
- severity: low
- fix:
- size: function
- cause: key validation treats undefined optional fields as supplied
- confidence: sure

## Naming a layered cue erases the first layer’s distinct name
- where: src/show.ts:217 (playKind)
- scenario: The named cue `intro` returns layers named `bass` and `treble`. The synthetic boundary already carries `intro`, yet only `treble` retains its factory name in the mix’s marks. Swapping the layer order swaps which distinct name survives.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the first layer’s name is deleted unconditionally
- confidence: sure

## The pack round-trip check misses lost private state
- where: src/testing.ts:336 (checkPack)
- scenario: Use the private-field Counter pattern from `test/values/motion/testing-deep.test.ts`, with a correct clone and `pack: state => state.value`, but an unpacker that always constructs `new Counter(0)`. When the original holds 1, the check passes because both instances have the same prototype and no visible own properties. Restoring from history loses the count.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unpacked state is compared structurally without checking its packed representation
- confidence: sure

## State-hook checks miss changes to property descriptors
- where: src/testing.ts:293 (checkClone), src/testing.ts:322 (checkPack)
- scenario: A clone or pack hook freezes its plain-object input and returns an independent copy or serialized data with the same values. The checker reports no input mutation because equality ignores extensibility and descriptor flags in these calls. The next step that increments the live state then throws.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: mutation checks use equality without descriptor comparison
- confidence: sure

## Patch checking ignores mutable state held on shared functions
- where: src/testing/deep.ts:368 (sharedIn)
- scenario: A patch's state factory returns a fresh object containing a shared callable counter created with `Object.assign(() => {}, { count: 0 })`. Its step increments `state.counter.count`. Both the state-sharing check and the step-landing comparison miss the cross-subject counter, since sharing skips functions and snapshots retain the exact same function.
- evidence: read
- severity: low
- fix:
- size: design
- cause: function values are treated as opaque references even when they have mutable own data
- confidence: sure

## Checking shared buffer aliases can corrupt a worker’s update
- where: src/testing/deep.ts:345 (sameStorage)
- scenario: A patch's state uses a SharedArrayBuffer whose first byte a worker updates with Atomics.store. During the pack/unpack alias check, if the worker stores 1 after the probe XOR and before its restoring XOR, the checker leaves 254 in the byte. The check can also expose the temporary flipped byte to the worker.
- evidence: read
- severity: low
- fix:
- size: design
- cause: alias detection modifies shared memory during a multi-operation probe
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

<!-- done: 7 findings, files read: 9 -->
