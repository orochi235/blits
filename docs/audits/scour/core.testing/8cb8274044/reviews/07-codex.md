## The patch checker compares values the mix discards
- where: src/testing.ts:250 (checkPatch)
- scenario: A patch accidentally spreads an incrementing debug field into its delta alongside a constant declared x. The mix drops the debug field and always folds the same x. The checker correctly reports the stray write but also reports a different delta for the same input, because the discarded value participates in the comparison. A throwing getter on a stray field likewise produces a callback error even though the stock fold never reads it.
- evidence: read
- severity: low
- fix:
- size: line
- cause: write enumeration doubles as the value sampling list
- confidence: sure

## The patch checker misses declared channels supplied by prototype getters
- where: src/testing.ts:244 (checkPatch)
- scenario: A patch returns an instance of a class with an x getter on its prototype and declares writes: ['x']. The getter returns a value from a mutable closure that changes on each call. The stock mix reads delta.x and sees different values. The getter is nonenumerable and inherited, so the checker never reads x and accepts the changing contribution. A throwing getter on that same channel also goes unreported.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: key enumeration substitutes for reading declared channel slots
- confidence: sure

## A thrown null-prototype object escapes the patch checker
- where: src/testing.ts:125 (checkPatch)
- scenario: A patch throws a plain diagnostic object created with Object.create(null) and carrying an error code but no message. The fallback String(e) throws a TypeError converting the object, so checkPatch throws and abandons the rest of the checks instead of recording the callback failure.
- evidence: read
- severity: low
- fix:
- size: function
- cause: exception formatting assumes every thrown value converts to a string
- confidence: sure

## The checker accepts record aliases that history breaks when copying
- where: src/testing.ts:289 (checkPatch)
- scenario: A patch initializes a fresh object per subject and calls setting.keep(owner, () => setting.state) to let a helper update that same object. The checker copies state and kept values independently and accepts both. History also copies them independently, so after restoring a record, updates through keep no longer reach setting.state. The checker should diagnose the alias that will be split.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: clone checks examine values separately instead of checking the record's alias relationships
- confidence: sure

## A custom clone can reuse one mutable output for every history record
- where: src/testing.ts:378 (checkClone)
- scenario: A patch author avoids allocations by copying the live counter into a reusable scratch object and returning it from clone. The scratch object has the right value and shares no reference with the live counter, so the one clone call passes. Two history snapshots then hold the same scratch object and the second snapshot overwrites the first. The checker should exercise more than one clone and verify independence between the results.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: clone output is checked against live state only once
- confidence: sure

## Clone and pack can replace a live state object without a mutation diagnostic
- where: src/testing.ts:365 (packState), src/testing.ts:379 (checkClone)
- scenario: A patch keeps a nested position object and a helper retains a reference to it. Its pack or clone hook assigns state.position = { ...state.position } while preparing a copy. The helper and state now refer to different objects, and subsequent updates through the helper stop affecting the patch. The mutation check accepts the replacement because it has the same descriptors and data. Subject mutation checking already distinguishes this kind of replacement by identity.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: state mutation checks omit snapshot origins
- confidence: sure

## The checker samples state from after the end of a short voice
- where: src/testing.ts:184 (checkPatch)
- scenario: Check a 100 ms patch with stepMs: 20 and the default 30 steps. Its step accumulates dt in state.age, and its at requires state.age to stay at or below the 100 ms life of the voice. On a standard one-pass voice fixed steps stop at the end. The checker advances the state to 600 ms, then evaluates every phase against that over-advanced state and reports a throw that the corresponding voice cannot produce.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: synthetic step schedule ignores the pass boundary
- confidence: sure

## Deep equality accepts a clone that changes a view's behavior on buffer growth
- where: src/testing/deep.ts:288 (equal)
- scenario: Use the resizable ArrayBuffer state covered by testing-deep.test.ts, with a Uint8Array created without a length so it follows buffer growth. A custom clone gives it an independent resizable buffer with the same bytes and creates the replacement view with the current length explicitly. Both views compare equal, but when a later step grows the copied buffer, the restored view stays at its old length and no longer exposes the new bytes.
- evidence: read
- severity: low
- fix:
- size: design
- cause: view comparison records current length but omits length tracking
- confidence: sure

## Subject snapshots miss mutations to inherited state
- where: src/testing/deep.ts:210 (snapshot)
- scenario: Pass a subject with settings inherited from a shared defaults object, for example a subject made with Object.create(defaults). Its at callback updates subject.settings.opacity in place. The original and the snapshot use the very same prototype and neither owns settings, so the checker accepts the patch even though it changes the settings for every subject using those defaults.
- evidence: read
- severity: low
- fix:
- size: design
- cause: prototype contents are shared by the baseline and never inspected for mutations
- confidence: sure

## Clone checks accept a copy that freezes writable state
- where: src/testing.ts:381 (checkClone)
- scenario: A patch starts with { count: 0 }, increments count in step, and implements clone as s => Object.freeze({ ...s }) because its author expects snapshots to stay read-only. The checker accepts the same values on an independent object. A seek or historical read that advances the restored state calls step on the frozen object, and the increment throws. Clone validation should detect that a writable property became read-only.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: clone comparison ignores writability and extensibility
- confidence: sure

## The serialization check rejects valid nondeterministic encodings
- where: src/testing.ts:429 (checkPack)
- scenario: The pack hook wraps a counter in { count, revision: ++revision } so the author can identify successive captures, and unpack restores count and ignores the capture revision. Each payload survives structuredClone and unpacks to an independent state with the original count. The checker still reports that unpack gives another state because packing the restored state assigns a new revision.
- evidence: read
- severity: low
- fix:
- size: design
- cause: state round-trip validation requires identical serialized data on a second pack
- confidence: sure

## Files read

src/refuse.ts  
src/shared.ts  
src/testing.ts  
src/testing/deep.ts  
src/warn.ts

<!-- done: 11 findings, files read: 5 -->
