## The checker pairs a stepped state with an earlier voice time
- where: src/testing.ts:221 (checkPatch)
- scenario: A 1,000 ms stateful patch runs three 100 ms steps and records the last step's elapsed time in state. Its read uses the difference between the sample's elapsed time and that recorded time to extrapolate a position. The checker passes elapsed 0 and phase 0 immediately after the step at elapsed 300, then also samples elapsed 250 with that same state. On ordinary forward playback those reads would see state stepped only up to the sample. A patch that guards against backward extrapolation reports a spurious throw.
- evidence: read
- severity: medium
- size: function
- cause: phase samples reuse the final stepped state with an independent elapsed timeline
- confidence: sure

## The checker misses mutable state shared by two records after stepping
- where: src/testing.ts:295 (checkPatch)
- scenario: A patch initializes each record with its own array, then lazily assigns an array held by the patch closure to a state field during its first step. Both runs land in structurally equal state and the default clone can copy the array, so the checker reports no problem. Both live records now hold the same mutable array, so a later step of one can change the other's state.
- evidence: read
- severity: medium
- size: function
- cause: only freshly initialized state and kept values undergo cross-record alias checks
- confidence: sure

## Invalid initial state can escape clone and serialization checks
- where: src/testing.ts:299 (checkPatch)
- scenario: A patch initializes state with a temporary setup callback and clears that field on its first positive-time step. The default checker sees only the post-step state and reports no problem. The mix can probe at the cue timestamp before a step is due and capture that initial record, whose callback the default clone cannot copy. The same gap applies to a pack hook that rejects the initial state only.
- evidence: read
- severity: medium
- size: function
- cause: clone and pack validation only inspect records after the configured steps
- confidence: sure

## Equivalent states are rejected when their serialized form contains varying metadata
- where: src/testing.ts:389 (checkClone), src/testing.ts:425 (checkPack)
- scenario: A patch packs a counter as { count, savedAt } with a timestamp or increasing save identifier, and unpack restores only count. The serialized object survives structuredClone and every restoration gives an independent, equal counter. The checker can still report that the clone or unpack changed state when the metadata differs between calls.
- evidence: read
- severity: medium
- size: design
- cause: the checker treats repeatable serialized data as part of the round-trip contract
- confidence: sure

## The checker misses clones that freeze or unfreeze data the patch uses
- where: src/testing.ts:344 (checkDefault), src/testing.ts:381 (checkClone), src/testing.ts:431 (checkPack)
- scenario: A patch freezes a plain state object to mark it complete and branches on Object.isFrozen(state). The default clone restores a writable, extensible object with the same fields. The checker accepts it, even though the restored record takes a different branch. The same comparison also accepts a custom clone or unpack that changes descriptor flags on otherwise equal data.
- evidence: read
- severity: medium
- size: function
- cause: restoration checks opt out of descriptor and extensibility comparisons
- confidence: sure

## Snapshot equality treats different boxed numbers as equal
- where: src/testing/deep.ts:91 (brand), src/testing/deep.ts:159 (shellOf), src/testing/deep.ts:247 (equal)
- scenario: A patch uses a Number object as state and reads state.valueOf(). Its custom clone returns new Number(0) for an original new Number(10). The snapshot keeps only the prototype and own properties, and equality accepts the clone despite its different valueOf() result. Boxed booleans have the same gap.
- evidence: read
- severity: low
- size: design
- cause: boxed primitive internal values are absent from snapshot and equality
- confidence: sure

## A fixed-length copy of a length-tracking view passes clone validation
- where: src/testing/deep.ts:124 (viewOf), src/testing/deep.ts:159 (shellOf), src/testing/deep.ts:280 (equal)
- scenario: A patch keeps a length-tracking Uint8Array over a resizable buffer, using the same resizable-buffer support exercised by testing-deep.test.ts. Its custom clone copies the buffer and constructs a new view with an explicit current length. The checker accepts the copy, but after growing the copied buffer the original kind of view would expose the new bytes and the clone's view stays short.
- evidence: read
- severity: low
- size: design
- cause: view snapshots and comparisons only keep effective offset and length
- confidence: sure

## Shared storage is missed when a growable buffer starts empty
- where: src/testing/deep.ts:412 (sameStorage)
- scenario: A patch uses a growable SharedArrayBuffer as in testing-deep.test.ts, starting at zero bytes until its first payload arrives. A default clone creates a separate wrapper over the same storage. sameStorage returns false at length zero, so checkPatch accepts the clone. Growing either wrapper changes the byte length visible through the other.
- evidence: read
- severity: low
- size: design
- cause: alias detection requires an existing probe byte
- confidence: sure

## A DataView outside a shrunken buffer aborts the checker
- where: src/testing/deep.ts:124 (viewOf), src/testing/deep.ts:159 (shellOf)
- scenario: A typed subject has a fixed DataView over a resizable ArrayBuffer and its owner shrinks the buffer below the view's range while the view is idle. checkPatch snapshots the subject before invoking the patch. Reading the out-of-bounds view's byteOffset or byteLength throws from that snapshot even if the patch reads only another subject field.
- evidence: read
- severity: low
- size: design
- cause: view snapshots assume offset and length getters are always readable
- confidence: sure

## Reusing a shared serialization buffer can corrupt earlier checkpoints without a diagnostic
- where: src/testing.ts:401 (checkPack)
- scenario: A patch stores a counter as a number in live state, writes it into a reusable SharedArrayBuffer in pack(), and has unpack() read the number into a new state object. Both checker round trips start from one pack call, and the buffer is outside live state, so validation passes. A later save overwrites the earlier checkpoint even when the history store takes a structured clone, because both serialized buffers still use the same storage.
- evidence: read
- severity: medium
- size: function
- cause: the checker compares packed storage to live state but never checks isolation across pack calls
- confidence: sure

## Files read

src/refuse.ts
src/shared.ts
src/testing.ts
src/testing/deep.ts
src/warn.ts

<!-- done: 10 findings, files read: 5 -->
