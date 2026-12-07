## checkPatch calls step without its patch receiver
- where: src/testing.ts:124 (checkPatch)
- scenario: A custom Patch implements step as a method that reads this.duration. The mix calls it as voice.patch.step, but checkPatch extracts the function and reports that a working step throws.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: unbound method invocation
- confidence: sure

## checkPatch misses writes to undeclared symbol channels
- where: src/testing.ts:147 (checkPatch)
- scenario: A patch declares x and returns a delta containing x and a symbol property. The checker reports no stray write because Object.keys skips the symbol.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: string-only key enumeration
- confidence: sure

## checkPatch can miss a subject mutation by state()
- where: src/testing.ts:131 (checkPatch)
- scenario: A state factory sets subject.initialized = true and returns a fresh object each time. The preliminary state check runs before the subject snapshot, so subsequent calls leave the subject equal to the baseline even though the checker mutated the input.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: snapshot taken after first callback
- confidence: sure

## Snapshot and equality silently ignore non-enumerable and symbol state
- where: src/testing/deep.ts:42 (snapshot)
- scenario: A clone loses a state object's symbol-keyed or non-enumerable field. The baseline drops that field too and equal compares only enumerable string keys, so checkPatch approves the loss. The same omission hides subject mutations at such keys.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: Object.keys omits own state
- confidence: sure

## Taking a snapshot can throw on ordinary getter-backed class state
- where: src/testing/deep.ts:42 (snapshot)
- scenario: A subject class has a getter-only property on its prototype and defines an enumerable own property of the same name with Object.defineProperty. Snapshot creates an object with that prototype, then assignment to the inherited getter throws before checkPatch can report any problems. An own data key named __proto__ similarly invokes an inherited setter instead of copying the key.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: copying own properties through assignment
- confidence: sure

## State equality treats arrays with different lengths as equal
- where: src/testing/deep.ts:79 (equal)
- scenario: A clone turns [1, ,] into [1], or at changes a subject array's length by adding holes. Both arrays have enumerable key 0 only, and equal approves the clone or misses the mutation.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: array length excluded from equality
- confidence: sure

## State equality misses lost aliases and changed cycles
- where: src/testing/deep.ts:62 (equal)
- scenario: A clone separately copies state.a and state.b when they reference one mutable object. Both copies have equal contents, so checkPatch approves a clone where updating a no longer updates b. A self-cycle can likewise compare equal to a different topology.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: cycle guard allows many-to-many object matches
- confidence: sure

## Clone checking misses source references reused at different positions
- where: src/testing/deep.ts:102 (sharedIn)
- scenario: State holds two distinct empty objects at a and b. A clone deep-copies b but puts source.a at copy.b. The copies compare equal by content and sharedIn only compares each field to the source field in the same position, so writing copy.b still changes source.a.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: positional comparison instead of source identity traversal
- confidence: sure

## Clone checking misses shared map keys and shared typed-array storage
- where: src/testing/deep.ts:108 (sharedIn)
- scenario: clone returns new Map(state) for state with mutable object keys and primitive values, or new Uint8Array(state.buffer) for a typed array. Mutating a cloned key or writing through the new view changes original state, while the checker visits only map values or typed-array numeric entries.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: traversal skips map keys and backing buffers
- confidence: sure

## Frozen collections bypass clone sharing checks
- where: src/testing/deep.ts:105 (sharedIn)
- scenario: A clone shares a nested Object.freeze(new Map()) or a frozen object containing a mutable array. The check returns without descending because the object is frozen. Map.set still works, and the nested array can still be changed through the clone.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: shallow freeze treated as deep immutability
- confidence: sure

## Bare show anchors miss named cues when a kind supplies a score
- where: src/show.ts:159 (playKind)
- scenario: A kind returns { patch, score: 'music' } for a cue named intro, then a cue from an unscored kind starts at { after: 'intro' }. play passes the score through on the first voice, and bare queries only match on the asker's own score. The second cue stays pending even though intro is a sibling in the same show.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: show-local anchors inherit the underlying score filter
- confidence: sure

## A show accepts an arc cue made entirely of empty parts
- where: src/show.ts:124 (check)
- scenario: { cues: [{ name: 'intro', enter: [], active: [], hold: 'open' }] } passes the no-parts check. playArc treats both arrays as absent but still cues an open arc owner with no playable parts, so the supposed cue can hold the show open without playing anything.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: presence check disagrees with empty-part normalization
- confidence: sure

## Buffer snapshots share bytes with the value they are meant to preserve
- where: src/testing/deep.ts:26 (snapshot)
- scenario: In Node, a patch changes a byte of a subject's Buffer. Buffer.slice returns a view of the same storage, so the baseline changes with the subject and checkPatch misses the mutation.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: polymorphic slice does not always copy
- confidence: sure

## State equality accepts a clone that changes a regular expression
- where: src/testing/deep.ts:79 (equal)
- scenario: State contains /walk/g and clone returns /run/g at the same position. The regexes use the same prototype and their pattern and flags are absent from Object.keys, so checkPatch approves a clone that matches different text.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: regex internal data omitted
- confidence: sure

## checkPatch calls zero-duration patches at phases they can never receive
- where: src/testing.ts:132 (checkPatch)
- scenario: A patch with duration 0 checks that phase is 0, as the Patch contract specifies for a patch with no passes. checkPatch calls it at 0.25 and reports a throw even though the live mix always gives it 0.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: unconditional phase sample grid
- confidence: sure

## checkPatch only looks for stray channels on its first run
- where: src/testing.ts:144 (checkPatch)
- scenario: A patch closes over a counter and starts returning an undeclared channel on the sixth call. The second run produces stray writes, but the checker only reports the different delta and omits the undeclared channel problem.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: write validation runs on only one result
- confidence: sure

## checkPatch throws on a null delta instead of returning a problem
- where: src/testing.ts:147 (checkPatch)
- scenario: A JavaScript patch's at returns null on a branch. The callback and snapshot finish without throwing, then Object.keys(null) runs outside the error handler. The checker throws instead of reporting the malformed delta alongside other problems.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: delta validation outside the guarded read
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

<!-- done: 17 findings, files read: 9 -->
