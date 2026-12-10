## checkPatch rejects callable hosts that cue accepts
- where: src/testing.ts:142 (checkPatch)
- scenario: Give a patch with `reads: ['gain']` a host built with `Object.assign(() => {}, { gain: 2 })`. A mix accepts the callable host and the callback can read its gain. The checker reports that host.gain is missing.
- evidence: read
- severity: medium
- size: line
- cause: host validation excludes functions
- confidence: sure

## checkPatch accepts kept values that history cannot copy
- where: src/testing.ts:237 (checkPatch)
- scenario: A patch keeps a small helper object with a method via `setting.keep(owner, init)` and uses the method to produce a repeatable delta. The checker returns no problem. History copies each kept value with the default clone in `keptOf`, which throws on the method. Even supplying a patch clone does not cover kept values.
- evidence: read
- severity: medium
- size: function
- cause: default clone validation covers explicit state only
- confidence: sure

## checkPatch misses shared state returned by a keep initializer
- where: src/testing.ts:222 (checkPatch)
- scenario: A patch uses `setting.keep(owner, () => cache)` where `cache` is one mutable object captured at patch construction. Both reads can give the same delta when the patch runs alone. The checker only looks for sharing between state() results, so it misses two subjects with separate keep entries that still point at the same mutable cache.
- evidence: read
- severity: medium
- size: function
- cause: cross-run alias validation omits keep entries
- confidence: sure

## checkPatch misses clone and pack callbacks that freeze their input
- where: src/testing.ts:294 (checkClone)
- scenario: Give a counter patch a clone that freezes its input and returns an independent copy with the same count. The checker reports no mutation because descriptor and extensibility checks are disabled. The next step on the original state cannot increment its count. A pack callback that freezes its input also escapes the mutation check at line 323.
- evidence: read
- severity: medium
- size: line
- cause: state mutation checks ignore property descriptors and extensibility
- confidence: sure

## checkPatch accepts clones that lose a resizable buffer's growth capacity
- where: src/testing/deep.ts:160 (shellOf)
- scenario: A patch holds a resizable ArrayBuffer for a growable sample cache and its custom clone makes a fixed buffer with the same bytes. checkPatch accepts it. The copy cannot grow when the patch next appends a sample. The engine's default clone has explicit handling for flexible buffers, but the testing snapshot drops that capability and equal compares only current bytes.
- evidence: read
- severity: low
- size: function
- cause: buffer snapshots and comparisons omit resizing metadata
- confidence: sure

## checkPatch misses replacement of a subject's child with an equal object
- where: src/testing.ts:151 (checkPatch)
- scenario: A caller holds a reference to `subject.position`. A patch assigns `subject.position = { ...subject.position }` in at(), then returns a constant delta. The checker reports no subject change, even though the caller's reference now points to an object the subject no longer uses.
- evidence: read
- severity: medium
- fix: src/testing/deep.ts
- size: design
- cause: subject change detection compares structure without retaining source identities
- confidence: sure

## checkPatch misses a clone that mutates private state even with pack available
- where: src/testing.ts:303 (checkClone)
- scenario: A counter class stores its count in a private field. Its clone accidentally increments the original and returns a distinct counter at that new count. Pack exposes the count and unpack faithfully restores it. The checker compares both packed counts only after cloning, so the original's mutation passes both the clone and serialization checks.
- evidence: read
- severity: medium
- size: function
- cause: packed baseline captured after clone runs
- confidence: sure

## checkPatch skips inherited enumerable writes that the mix flags
- where: src/testing.ts:232 (checkPatch)
- scenario: A patch declares writes of x and returns `Object.setPrototypeOf({ x: 1 }, { y: 2 })`. The mix enumerates y with for-in and warns that it is undeclared. The checker enumerates only own keys and returns no problem, although it is meant to check the patch's writes.
- evidence: read
- severity: low
- size: function
- cause: checker and runtime enumerate different sets of delta keys
- confidence: sure

## Files read

src/refuse.ts
src/shared.ts
src/testing.ts
src/testing/deep.ts
src/warn.ts

<!-- done: 8 findings, files read: 5 -->
