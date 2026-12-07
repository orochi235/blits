## Starting a fling on a saturated overscroll makes the subject jump on release
- where: src/fling.ts:111 (unresist)
- scenario: With give 120, catch a glide 119.5 units past its upper bound. Pointer down holds it there, but pointer up at the same coordinates puts it 118.8 units past the bound and records that jump as pointer movement, so even a stationary click can push the slide.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: clamped inverse resistance
- confidence: sure

## Disposing an active fling leaves its pointer capture on the target
- where: src/fling.ts:229 (fling disposer)
- scenario: Unmount the gesture handler while its element remains mounted and a pointer is down. The disposer removes the listeners but the element still captures that pointer until release or cancellation, so a replacement interaction on another element misses its pointer events.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: teardown ignores pointer capture
- confidence: sure

## A missing show kind can resolve to an Object prototype method
- where: src/show.ts:108 (check)
- scenario: Play a show with a valid first cue and a second cue whose kind is "toString" against an ordinary kinds object without that key. The upfront check accepts it, the first factory runs, and then the inherited method is invoked and throws instead of rejecting the unknown kind before any factory runs.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: inherited properties count as registered kinds
- confidence: sure

## A throwing step escapes checkPatch after it has already been diagnosed
- where: src/testing.ts:134 (checkPatch)
- scenario: Pass a patch whose step throws every time. The first stepped() call records "at() or step() threw", but the later state checks call stepped() again outside the catch, so the caller gets an exception instead of the documented array of problems.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: unguarded repeat of a failed step
- confidence: sure

## checkPatch resets kept state on every fixed step
- where: src/testing.ts:105 (checkPatch)
- scenario: A deterministic patch uses setting.keep(owner, () => ({ ticks: 0 })) to accumulate steps and publishes the counter through its state. The mix sees the same kept object on each step, but checkPatch initializes it afresh each time and again for every read. A bug conditional on the second step's kept counter can therefore pass the check.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: fresh keep storage for each sample
- confidence: sure

## checkPatch reports unchanged NaN fields as mutations
- where: src/testing.ts:131 (checkPatch)
- scenario: Check a pure patch with a subject like { measured: NaN } where NaN means the reading is missing. The detached copy preserves NaN, but same compares it with === and reports that the patch changed its subject.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: plain-data equality treats NaN as unequal to itself
- confidence: sure

## checkPatch misses mutations and nondeterminism inside Maps and Sets
- where: src/testing.ts:131 (checkPatch)
- scenario: A patch adds an entry to a Map stored on its subject, or its step leaves different Map entries on otherwise identical runs. Cloning preserves the original Map contents, but same compares enumerable object keys, so the checker accepts the changed contents.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: equality ignores built-in collection contents
- confidence: sure

## checkPatch throws before sampling subjects with methods stored as fields
- where: src/testing.ts:110 (checkPatch)
- scenario: Pass a subject such as { id: 1, measure: () => 20 } to a patch that only reads it. A mix can use this subject, but the checker's snapshot falls back to structuredClone, which rejects the function field before at or step can run.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: subject snapshots require structured-cloneable inputs
- confidence: sure

## A show cue can run longer than its explicit length when its start uses the next matching mark
- where: src/show.ts:153 (playKind)
- scenario: A cue starts with { with: { name: "beat", resolver: "next" } } and has length 100. Two sibling cues named beat start at 200 and 500. Sync at 200 to start the cue and again at 250. The live cue keeps its start at 200, but its end query now picks the second beat and moves the end from 300 to 600.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: design
- cause: end independently resolves the start query again
- confidence: sure

## The show API types hide release on a returned arc handle
- where: src/show.ts:173 (playArc)
- scenario: Play an arc cue with hold: "open" and call release on the corresponding entry in play(...).cues. The object has release at runtime, but both playArc and the public ShowHandle.cues type expose only Handle, so the documented use requires a cast to compile.
- evidence: read
- severity: medium
- fix: src/types/show.ts
- size: function
- cause: arc handle narrowed to base handle
- confidence: sure

## Moving across the unused pointer axis can fling a subject that was already at rest
- where: src/fling.ts:205 (move)
- scenario: With axis y, move from y=0 to y=80 at 40 ms, then move horizontally at 90 ms with y still 80 and release at 95 ms. The horizontal move adds a sample and refreshes the stop timer, so the default tracker gives a positive vertical fling despite 55 ms without vertical movement.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: unchanged positions refresh the last movement time
- confidence: sure

## An infinite tracking window holds every pointer sample
- where: src/fling.ts:36 (track)
- scenario: Create a long-lived track with ms: Infinity, and feed it a continuous stream of finite event timestamps. The option passes validation, but no sample expires, so storage and each velocity calculation grow for the life of the track.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: nonfinite window passes positive-duration check
- confidence: sure

## Infinite overscroll allowance sends NaN to the motion
- where: src/fling.ts:147 (fling)
- scenario: Set give: Infinity to allow dragging a bounded glide an arbitrary distance beyond its edge. The option passes validation, but the first move beyond the edge evaluates Infinity multiplied by zero in resist and sends NaN to motion.set.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: resistance formula receives a nonfinite allowance
- confidence: sure

## An empty vector tracker returns a scalar
- where: src/fling.ts:78 (track)
- scenario: Create track<[number, number]>() and destructure its velocity before the first sample, for example when drawing the initial debug readout. The type promises a tuple, but the runtime returns 0 and destructuring throws.
- evidence: read
- severity: medium
- fix: 
- size: design
- cause: vector shape is unknown before the first sample
- confidence: sure

## checkPatch can hang on infinitely many requested steps
- where: src/testing.ts:100 (checkPatch)
- scenario: Call checkPatch on a stateful patch with steps: Infinity, for example from an unbounded duration divided by stepMs. The synchronous loop never terminates.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: step count is used without a finite bound
- confidence: sure

## checkPatch overflows on an unchanged cyclic subject
- where: src/testing.ts:131 (checkPatch)
- scenario: Check a pure patch with a scene node whose child links back to its parent. structuredClone preserves the cycle, then same follows it indefinitely and throws a stack overflow instead of reporting results.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: equality has no visited-pair tracking
- confidence: sure

## checkPatch accepts a clone that shares nested mutable state
- where: src/testing.ts:137 (checkPatch)
- scenario: A patch keeps { trail: [] } and defines clone as s => ({ ...s }). checkPatch accepts the equal and distinct outer object even though both trails are the same array. A subsequent step can mutate the copy that history or a projection expected to keep unchanged.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: clone alias detection only checks the root
- confidence: sure

## checkPatch skips the pack and unpack contract when a patch keeps state only through keep
- where: src/testing.ts:133 (checkPatch)
- scenario: A function patch uses setting.keep in at and provides pack but accidentally omits unpack. With neither a state factory nor step, checkPatch skips its pair validation entirely and returns no warning about the incomplete pair.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: serialization checks are gated on state or step
- confidence: sure

## checkPatch feeds impossible elapsed values to an indefinite patch
- where: src/testing.ts:115 (checkPatch)
- scenario: A function patch with duration Infinity computes a finite position from setting.elapsed during ordinary playback. checkPatch calls it first with 0 * Infinity (NaN), then with Infinity at the other sample points, and can flag the otherwise deterministic output as different across runs. The mix samples these patches at phase 0 with finite elapsed time.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: phase-to-elapsed multiplication assumes finite duration
- confidence: sure

## A track reports NaN for an axis absent from an earlier sample
- where: src/fling.ts:70 (track)
- scenario: A track<number[]>() gets [10] at 0 ms and [20, 30] at 10 ms, for example when a second coordinate starts being reported. Both inputs satisfy the declared sample type, but the regression includes undefined for the earlier sample's second axis and returns [1000, NaN]. The tracker neither rejects the dimension change nor starts tracking the new axis from its first sample.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: regression width is overwritten by the latest sample
- confidence: sure

## checkPatch can accept a clone or pack callback that overwrites live state
- where: src/testing.ts:138 (checkPatch)
- scenario: A clone callback mistakenly runs state.items.splice(0) and returns a copy of the emptied state. checkPatch compares the returned copy to the already emptied input and accepts it. A history read using that callback would erase the items from the live state. The round-trip pack check similarly compares against its input only after calling pack.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: comparison baseline is captured after the callback can mutate it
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
<!-- done: 21 findings, files read: 9 -->
