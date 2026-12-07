## Snapshots miss mutations to symbol and non-enumerable properties
- where: src/testing/deep.ts:42 (snapshot)
- scenario: A patch mutates subject[Symbol.for('position')], or truncates a sparse subject array from length 5 to 0 without removing any enumerable keys. The equality check ignores those own keys, so checkPatch can pass despite the mutation.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: enumerable string keys used for own-property traversal
- confidence: sure

## Snapshotting a class instance with a getter-only property can throw before checkPatch runs
- where: src/testing/deep.ts:42 (snapshot)
- scenario: A subclass defines an enumerable own class field x shadowing a getter-only x on a base prototype. The snapshot inherits the getter and assigns x by ordinary assignment, which throws in an ES module. checkPatch throws even for a pure patch.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: assignment through inherited accessors
- confidence: sure

## Snapshotting a Node Buffer leaves it sharing the original bytes
- where: src/testing/deep.ts:26 (snapshot)
- scenario: A patch increments subject.buffer[0] on a Node Buffer. The snapshot used Buffer.slice(), whose bytes alias the source, so the original and snapshot still compare equal and checkPatch misses the mutation.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: polymorphic slice can return a view
- confidence: sure

## Equality hides changes to shared references in a state round trip
- where: src/testing/deep.ts:57 (equal)
- scenario: State starts as { a: point, b: point } and unpack returns two distinct but identical points. checkPatch accepts the round trip, though a later step incrementing a.x will now leave b.x unchanged.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: cycle tracking permits one object to match multiple objects
- confidence: sure

## Clone validation misses shared references moved to another property or used as map keys
- where: src/testing/deep.ts:102 (sharedIn)
- scenario: A clone copies { a, b } as { a: { ...a }, b: a } when source a and b contain identical coordinates, or clones a Map's values and reuses its mutable object keys. Equality passes and sharedIn misses the source objects, so checkPatch accepts a clone that can mutate the live state.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: path-aligned comparison that visits only map values
- confidence: sure

## Clone validation misses mutable backing memory shared by distinct views
- where: src/testing/deep.ts:119 (sharedIn)
- scenario: A patch clones Uint8Array state with state.subarray(). The bytes compare equal and none of the enumerable positions contain object references. checkPatch accepts the clone even though writes through it modify live state.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: view backing storage omitted from sharing checks
- confidence: sure

## Clone validation accepts mutable state behind a shallow freeze
- where: src/testing/deep.ts:105 (sharedIn)
- scenario: clone spreads the root of { nested: Object.freeze({ point: { x: 0 } }) } and shares nested. checkPatch accepts the result because sharedIn stops at the frozen wrapper, although changing copy.nested.point.x changes the source.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: shallow freeze treated as deep immutability
- confidence: sure

## Equality accepts a round trip that changes a regular expression
- where: src/testing/deep.ts:79 (equal)
- scenario: A patch keeps /left/i in its state and unpacks it as /right/. Both have the same prototype and no enumerable keys, so checkPatch accepts the changed state although its next pattern match gives a different answer.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: regular expression pattern and flags omitted from equality
- confidence: sure

## Equality ignores the sign of zero in patch output
- where: src/testing/deep.ts:59 (equal)
- scenario: at() alternates between -0 and +0 across otherwise identical runs. checkPatch accepts the deltas as equal even though the sign is observable, such as through atan2 in a downstream channel.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: strict equality conflates negative and positive zero
- confidence: sure

## checkPatch calls step without its patch receiver
- where: src/testing.ts:124 (checkPatch)
- scenario: A custom Patch implements step as a method that reads this.duration. A variable-step mix calls voice.patch.step and supplies the receiver. checkPatch extracts the method and calls it unbound, reporting a throw on a patch that works in that mix.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: detached step method
- confidence: sure

## checkPatch feeds untimed patches phases a mix never reads
- where: src/testing.ts:132 (checkPatch)
- scenario: A duration-0 patch asserts that phase is 0, as documented for patches without passes. checkPatch calls it at 0.25 and reports an at() error even though the mix only uses phase 0.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: phase sampling ignores zero duration
- confidence: sure

## checkPatch checks the subject before its final state runs can change it
- where: src/testing.ts:152 (checkPatch)
- scenario: A step callback mutates its subject only in the third fresh run, for example when its state() factory assigns that run a particular seed. The mutation happens during the state comparison after the only subject check, so it goes unreported.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: subject checked before the last callbacks
- confidence: sure

## checkPatch misses a shared mutable child returned by a state factory
- where: src/testing.ts:111 (checkPatch)
- scenario: state() returns { point: sharedPoint } for every subject. With a step that writes a fixed x to point, each run gives the same delta and state, and the fresh wrappers pass the identity check. The actual mix's subjects still overwrite each other's state.
- evidence: read
- severity: medium
- fix: src/testing/deep.ts
- size: function
- cause: state isolation checked only at the root
- confidence: sure

## checkPatch can miss writes outside the declared channels on its second read
- where: src/testing.ts:146 (checkPatch)
- scenario: at() emits an undeclared channel only on its second run. The comparer may report a nondeterministic delta but the write diagnostic inspects only the first run, so checkPatch omits the separate writes violation.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: write validation only runs on the first batch of deltas
- confidence: sure

## The lean entry can retain lane code in a tree-shaken bundle
- where: src/lean.ts:1 (mix)
- scenario: A host bundles the README lean import with a bundler that preserves top-level side effects within used modules. The lean mix needs made from mixer.js, which imports Lanes. The Lanes module installs its methods with top-level Object.defineProperty calls on Lanes.prototype, retaining the lane class and the installed method implementations even when the stock mixer export is unused.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/engine/lanes/lanes.ts
- size: design
- cause: lean and stock engine share a module with a side-effectful lanes dependency
- confidence: likely

## A warning can suppress a later error about the same object
- where: src/warn.ts:24 (errorOnce)
- scenario: Two GPU mixes use the same shader patch. The first mix's twin check warns that the values disagree. The second mix's separate twin checker hits a readback error for the same shader runner. The first warning marked the shared runner in the WeakSet used by errorOnce, suppressing the first error.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: warning and error deduplication share one set
- confidence: sure

## A kind cue can end before its declared length or end
- where: src/show.ts:159 (playKind)
- scenario: A kind returns a fixed 100 ms patch and a cue gives it length 500, or anchors its end to a sibling 500 ms away. playKind sets the end anchor but does nothing to extend the voice through it. The engine begins its natural fade after 100 ms and ignores the later anchored fade, so the cue disappears early and an after anchor can follow the early end.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: cue end enforced only as a scheduled fade
- confidence: sure

## An invalid explicit cue length is caught after play has started
- where: src/show.ts:112 (check)
- scenario: The first cue has a valid kind whose factory updates a host counter, and the second has length -1. play's initial validation accepts both. It creates the owner, calls the first factory and cues its voices before rejecting the second. Dropping the owner cannot undo the factory call, though play promises to check all cues before cueing any.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: declarative length validation deferred until voice creation
- confidence: sure

## onWake can observe a show before any of its cues are installed
- where: src/show.ts:228 (play)
- scenario: On an idle mix, a host subscribes to onWake and reads voices synchronously to update its inspector. mix.owns can wake it with only the show owner installed, before play creates its cues. The mix can remain marked stirred throughout the later cue calls, so the listener receives no complete view of the show from that host call.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: composite show creation exposes individual wake notifications
- confidence: sure

## Snapshotting a Map or Set subclass can report mutation for a pure patch
- where: src/testing/deep.ts:33 (snapshot)
- scenario: A subject's data includes an instance of class Tags extends Set {}. A pure patch leaves it untouched, but snapshot makes a plain Set and equal rejects the different prototype, so checkPatch reports a changed subject.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: specialized snapshot branches discard the original prototype
- confidence: sure

## An arc with only an empty part can keep a show alive indefinitely
- where: src/show.ts:124 (check)
- scenario: play receives { cues: [{ active: [], hold: 'open' }] }. The presence check accepts active, then playArc normalizes the empty array to no part. It installs a childless open arc whose end is Infinity, keeping the show live with nothing to play. The same no-part cue with active omitted is rejected.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: validation and playback disagree about empty parts
- confidence: sure

## checkPatch never exercises timestamp-dependent reads beyond time zero
- where: src/testing.ts:138 (checkPatch)
- scenario: at() writes an undeclared debug channel when setting.timestamp reaches 50 ms. A voice cued at time zero can do this halfway through its 100 ms pass. checkPatch samples that phase with timestamp still 0, so it does not detect the extra write.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: phase sampling updates elapsed but never timestamp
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

<!-- done: 22 findings, files read: 9 -->
