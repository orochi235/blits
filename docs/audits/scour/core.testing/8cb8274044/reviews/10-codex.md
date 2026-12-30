## The checker skips live reads during the step warmup
- where: src/testing.ts:230 (checkPatch)
- scenario: Check a 100 ms function patch with a step hook and an `at` that throws on its initial read, or one whose first `at` initializes a per-record `setting.keep` cache that its step reads. With the default steps, the checker substitutes empty deltas until the later sampled pass. The initial throw goes unreported, and the steps run without the initialization they would have seen in live play.
- evidence: read
- severity: medium
- size: function
- cause: warmup probes bypass the original callback
- confidence: sure

## State and step hooks on a keys patch escape the checker
- where: src/testing.ts:247 (checkPatch)
- scenario: Spread a `keys()` patch and add a typed `state: () => ({ n: 0 })` and `step: (state: { n: number }) => { state.n++; }`, along with a clone that incorrectly drops the final count. Live play runs those hooks before reading the built keys. The checker cues the original patch, skips the warmup loop, and checks cloning against its own untouched `undefined` placeholder. A clone that tolerates that placeholder passes despite dropping live state.
- evidence: read
- severity: medium
- size: function
- cause: the built-keys branch bypasses hook instrumentation
- confidence: sure

## A different result from the second clone can pass
- where: src/testing.ts:532 (checkClone)
- scenario: A clone reads a counter, returns a fresh correct copy on odd calls, and returns a fresh copy with `n: 0` on even calls for state `{ n: 7 }`. Without pack hooks the checker compares only the first value and checks the second only for storage shared with the first. The even calls lose state in real reads and the checker returns no diagnostic.
- evidence: read
- severity: medium
- size: line
- cause: second clone result is only checked for sharing
- confidence: sure

## Debug registry settings change the result of a patch check
- where: src/testing.ts:255 (checkPatch)
- scenario: Install a debug registry default history with a store, then check a stateful patch with plain state and no pack hooks. The checker's temporary mix inherits the store and cue refuses the patch. The same check without the registry setting succeeds, even though the patch, subject and options are identical and the patch is valid in a mix without a store.
- evidence: read
- severity: medium
- size: line
- cause: diagnostic mixes are listed in the debug registry by default
- confidence: sure

## Repeated objects can hide a changed field in packed data
- where: src/testing.ts:477 (matchesPacked)
- scenario: Pack a class's private count as `{ left: point, right: point }`, where `point = { n: count }`, and separately implement unpack to restore the count from the right branch. A broken clone can produce a class instance whose packed right branch has the correct count but whose packed left branch has the wrong count. The comparison pops right first and marks the original point visited, then skips the left comparison entirely. The checker misses the clone's different packed data, even though both baseline encodings agreed on the left count.
- evidence: read
- severity: low
- size: function
- cause: cycle detection keys on only one of the three objects
- confidence: sure

## Initial-state clones skip the packed-data check
- where: src/testing.ts:388 (checkPatch)
- scenario: A patch starts a class instance with a private counter at 7, and its first step resets the counter to 0. Its clone always constructs a counter at 0, while its pack and unpack correctly preserve the count. With positive steps, the packed clone check sees only the stepped counter at 0. The separate initial-state check gives the clone checker no pack hook, so the lost initial count passes even though a read can copy the record before its first step. Checking the same patch with zero steps exposes the defect.
- evidence: read
- severity: medium
- size: function
- cause: initial clone check omits the independent packed baseline
- confidence: sure

## Packed clone checks can blame correct clones for distinct initial states
- where: src/testing.ts:505 (checkClone)
- scenario: A state factory gives each new record a distinct private ID. Both clone and pack preserve the ID, and unpack restores it. The independent baseline record gets a different ID but compares equal through public fields. The checker treats that baseline's stable packed ID as the expected ID of the live record and its clone, falsely claiming the clone mutated the live state and produced different packed data.
- evidence: read
- severity: medium
- size: function
- cause: visible equality is used to infer equal packed baselines
- confidence: sure

## A per-record nested keep owner makes a deterministic step look nondeterministic
- where: src/testing.ts:413 (keepOwners)
- scenario: A state factory creates `{ cache: {} }` and each step increments `setting.keep(state.cache, () => ({ n: 0 })).n`. Both runs start with equal state and end with equal kept counts. The checker treats their corresponding cache owners as unequal identities and reports that the step landed somewhere else. The same keyed-cache pattern passes when the owner is the state object itself.
- evidence: read
- severity: low
- size: function
- cause: only the root state owner is normalized across fresh records
- confidence: sure

## Files read

src/testing.ts

<!-- done: 8 findings, files read: 1 -->
