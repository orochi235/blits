## A fresh vector track returns a scalar
- where: src/fling.ts:78 (track.velocity)
- scenario: Call track<[number, number]>().velocity() before adding a sample → it returns the number 0, so destructuring the promised tuple throws. The empty track needs a type-correct zero or an API that represents the unknown shape.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the empty zero uses scalar defaults before the first sample supplies a shape
- confidence: sure

## Removing a fling mid-drag leaves the glide held past its bound
- where: src/fling.ts:229 (fling teardown)
- scenario: Drag a bounded glide into overscroll and call the returned cleanup while the pointer is down → the listeners disappear, leaving the last set position held beyond the edge and the element capturing the pointer until it is released. Teardown should end the drag like cancellation and release its capture.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: teardown removes listeners without ending the active drag
- confidence: sure

## Regrabbing a deeply overscrolled glide makes it jump on release
- where: src/fling.ts:110 (unresist)
- scenario: Regrab a moving glide 50 units beyond its bound with give: 40, then release without moving → pointerdown holds the original position but pointerup places it 39.6 units past the bound, inserts that jump into the velocity samples, and can fling from a stationary pointer.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the clamped inverse changes the drag origin even at zero pointer displacement
- confidence: sure

## A rejected pointer capture locks fling to the failed pointer
- where: src/fling.ts:183 (fling.down)
- scenario: Run against a DOM element receiving a synthetic pointerdown for an inactive pointer ID, or a stand-in whose capture fails → setPointerCapture throws after id is assigned, and a later genuine pointerdown is ignored. A failed press should leave the handler ready for the next pointer.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: active pointer is committed before capture succeeds
- confidence: sure

## Infinite track windows retain every sample
- where: src/fling.ts:36 (track)
- scenario: Use track({ ms: Infinity }) for an ongoing draw surface and feed it finite timestamps → every sample stays in both arrays and every velocity read revisits the entire path. The track should reject a nonfinite window or keep bounded state for it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the window validation admits Infinity but trimming requires a finite window
- confidence: sure

## Unknown show kinds can pass validation through the registry prototype
- where: src/show.ts:108 (check)
- scenario: Play a show with kind "toString" and a plain object registry that does not define it → preflight accepts Object.prototype.toString, then playback invokes it and fails while interpreting its string result as a patch. The missing kind should be reported before creating the owner or calling earlier factories.
- evidence: read
- severity: low
- fix:
- size: line
- cause: registry lookup includes inherited Object.prototype methods
- confidence: sure

## Patch checker throws after diagnosing a failing step
- where: src/testing.ts:134 (checkPatch)
- scenario: Check a patch whose step throws on its first call → the first run catches it and records a problem, then the later stepped() call throws the same error out of checkPatch. A checker caller should receive the diagnostic array.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: state checks rerun stepping outside the diagnostic try block
- confidence: sure

## Patch checker resets kept state at every callback
- where: src/testing.ts:105 (checkPatch)
- scenario: A patch increments a counter in setting.keep during step and reads that counter in at → a live mix sees the accumulated count for the subject while checkPatch creates a fresh keep store on each tick and each read. Stateful behavior after several ticks can escape the checks.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: each callback constructs a separate setting with its own keep map
- confidence: sure

## Patch checker rejects a declared numeric channel as an undeclared write
- where: src/testing.ts:124 (checkPatch)
- scenario: Define a patch with writes: [0] that returns { 0: 1 } on a pose type with numeric key 0 → the declaration stays numeric in the set and Object.keys yields the string "0", so the checker flags a declared write.
- evidence: read
- severity: low
- fix:
- size: function
- cause: declared and returned keys use different representations
- confidence: sure

## Patch checker misses subject mutations inside Maps and Dates
- where: src/testing.ts:131 (checkPatch)
- scenario: A patch mutates a subject's Date with setTime or adds a Map entry and returns a stable delta → cloning preserves the original built-in value, but the plain-data equality check sees zero enumerable keys on both instances and reports no mutation.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: plain-data equality ignores built-in object contents
- confidence: sure

## Checking a cyclic subject overflows the stack
- where: src/testing.ts:131 (checkPatch)
- scenario: Give the checker a scene node whose parent links back to it as a child, with a patch that only reads the node → clone handles the cycle, but the comparison with the distinct copy recurses indefinitely and throws.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: deep comparison lacks cycle tracking
- confidence: sure

## Patch checker rejects history state encodings that survive structured cloning
- where: src/testing.ts:146 (checkPatch)
- scenario: A patch packs numerical state as a Map and unpacks it with data.get("x") → the supported structured-clone representation preserves those entries, while checkPatch JSON-encodes it to {} and throws from unpack.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pack validation tests JSON instead of the documented structured-clone contract
- confidence: sure

## Patch checker throws on a subject with a method
- where: src/testing.ts:110 (checkPatch)
- scenario: Check a patch that reads a subject with an own callback property, such as { x: 1, onMove: () => {} } → the mix can pass that subject to the patch, but the checker unconditionally structured-clones it and throws before evaluating the patch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: subject snapshots require structured-cloneable inputs
- confidence: sure

## A warning suppresses a later error about the same object
- where: src/warn.ts:24 (errorOnce)
- scenario: In development, warnOnce(about, message) logs a warning and a subsequent errorOnce(about, failure) stays silent even on its first call. For example, a GPU twin comparison can warn for one output before throwing while checking another, and the catch's error for that runner is suppressed.
- evidence: read
- severity: low
- fix:
- size: line
- cause: warning and error deduplication share the same WeakSet
- confidence: sure

## Infinite fling resistance writes NaN past an edge
- where: src/fling.ts:147 (fling)
- scenario: Set give: Infinity on a bounded glide and drag a finite distance past the edge → validation succeeds and the resistance formula computes Infinity times zero, sending NaN to motion.set. The option should produce a finite position or be rejected before the drag.
- evidence: read
- severity: low
- fix:
- size: line
- cause: give validation admits infinity but the resistance formula assumes a finite limit
- confidence: sure

## An empty arc part can cut off the preceding piece
- where: src/show.ts:174 (playArc)
- scenario: Build a show with an enter piece, hold: 1000 and active: [] because no active layers are enabled → the empty array reaches mix.arc as a present part, so the enter piece's segment ends at the start of the hold and nothing supplies the held pose. Omitting the empty part lets the enter pose hold through that interval.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: an empty piece list is forwarded as a present part
- confidence: sure

## A large generated show can exceed the argument limit before cueing
- where: src/show.ts:218 (play)
- scenario: Play a generated 200,000-cue show on V8 with no owner fade.out override → spreading all cue fade lengths into Math.max exceeds the call argument limit and throws before any cue is scheduled. Accumulating the maximum works independently of that limit.
- evidence: read
- severity: low
- fix:
- size: line
- cause: each cue becomes a separate function argument
- confidence: sure

## Patch checker accepts clones that share mutable nested state
- where: src/testing.ts:139 (checkPatch)
- scenario: A patch stores { body: { x: 0 } } and supplies clone: state => ({ ...state }) → the checker sees a new top-level object with equal contents and returns no clone diagnostic. A copied timeline that steps body.x can then change the original state despite the clone contract.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the clone check only tests identity at the root
- confidence: sure

## An infinite step count hangs the patch checker
- where: src/testing.ts:100 (checkPatch)
- scenario: Pass steps: Infinity with a patch that has a step callback → the first stepping loop never terminates. The checker should reject a count that cannot finish.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the step count is never validated
- confidence: sure

## Files read

src/fling.ts
src/gpu.ts
src/index.ts
src/lean.ts
src/shared.ts
src/show.ts
src/testing.ts
src/types.ts
src/warn.ts
<!-- done: 19 findings, files read: 9 -->
