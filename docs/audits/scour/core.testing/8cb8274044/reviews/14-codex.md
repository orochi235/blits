## Debug registry defaults can change the result of a patch check
- where: src/testing.ts:255 (checkPatch.run)
- scenario: Set the watched registry's default history to a history with a store, then check a patch with plain per-subject state and no pack or unpack. The temporary mix inherits the store and cue rejects the patch, even though the requested check has no store requirement. The listed temporary mixes also dispatch add and gone events to registry subscribers.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: line
- cause: temporary test mix opts into the global registry
- confidence: sure

## Only the first result of a custom clone is checked against its input
- where: src/testing.ts:532 (checkClone)
- scenario: A clone returns a fresh equal object on its first call for a given state and a fresh reset object on the next, for example because the first copy consumes an iterator cached per state. The second result is checked only for sharing with the first, so the reset passes even though a second read ahead would restore the wrong state.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: function
- cause: repeat clone checked only for cross-copy aliasing
- confidence: sure

## Packed comparison can overlook a change in shared references
- where: src/testing.ts:475 (matchesPacked)
- scenario: A class packs two fields pointing at the same point object, and an incorrect clone or unpack gives it two independent equal points instead. With private fields, the outer state comparison cannot see the change. The packed walker visits the original point once and skips the other occurrence, so it accepts data whose meaning changes when one point is edited.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: function
- cause: visited set tracks only the first encoding's identity
- confidence: sure

## Packed comparison can accept a different container for stable data
- where: src/testing.ts:478 (matchesPacked)
- scenario: A class with private state consistently packs an empty object for its initial state, but after a faulty clone or unpack packs null. The stable object has no keys, so the walker accepts null without comparing its kind. The incorrect state passes despite the stable encoding changing.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: function
- cause: plain-object branch compares only common keys
- confidence: sure

## Keyed patches with a step bypass the step and state checks
- where: src/testing.ts:250 (checkPatch.run)
- scenario: Extend a keys() result with a typed state factory returning a fresh counter and a step that increments it. The engine runs both callbacks for a keyed voice. The checker plays the original object, skips its warmup frames, and never assigns the state it later compares or passes to clone and pack. For instance a valid clone that reads the counter can throw on the undefined state supplied by the checker, and step-only comparison runs can finish without stepping at all.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: function
- cause: keyed interpolation bypass also bypasses state and step instrumentation
- confidence: sure

## Step comparison flags equivalent owners allocated in fresh state
- where: src/testing.ts:413 (keepOwners)
- scenario: A patch initializes state to { owner: {} } and its deterministic step uses setting.keep(state.owner, () => ({ count: 0 })). The owner stays stable for each live record and the two step runs start and land on equal data, yet the checker reports different landings because the nested owner references differ between fresh records. The same mismatch can also suppress delta comparison.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: design
- cause: owner normalization recognizes only the state root
- confidence: sure

## Warmup steps miss values initialized by at on earlier frames
- where: src/testing.ts:230 (checkPatch.run)
- scenario: A patch keeps a per-record calibration in at on the initial probe. Its step looks up the same owner with a fallback initializer that throws if calibration has not happened. Probing an ordinary fixed-step mix from time zero initializes the calibration before the first step. The checker probes on the same schedule but suppresses at during warmup, so it reports that step throws.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: function
- cause: warmup frames suppress the patch's sampling callback
- confidence: sure

## The initial-state clone check ignores available packed data
- where: src/testing.ts:388 (checkPatch)
- scenario: A class stores a private starting value from the subject. The first step moves it to a fixed running value, and a buggy clone always constructs the running value. With working pack and unpack hooks, the landed-state checks pass. The pre-step check deliberately omits pack, so the initial clone also passes even though it drops the starting value and packing would expose the difference.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: function
- cause: initial clone compared without a packed baseline
- confidence: sure

## Files read

src/testing.ts

<!-- done: 8 findings, files read: 1 -->
