## Falling back to native cloning can read a getter twice and record the wrong value
- where: src/engine/mix/debug/clone.ts:16 (clone)
- scenario: Clone an object whose first enumerable getter increments a counter and whose next property is a Map. The fast path calls the getter, then bails at the Map and calls native cloning on the original object. The copy records the second getter value and the source counter advances twice. Native cloning reads the getter once.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: fallback restarts after observable reads
- confidence: sure

## The fast clone copies a property that a getter made non-enumerable
- where: src/engine/mix/debug/clone.ts:102 (copied)
- scenario: An enumerable getter for the first key changes a later own key to non-enumerable. The later key stays on the initial Object.keys list and passes Object.hasOwn, so it appears in the result. Native cloning skips it at the time it would have been read. The same check is used for arrays.
- evidence: read
- severity: low
- fix:
- size: line
- cause: stale enumerability check
- confidence: sure

## A typed array can lose length tracking when its backing buffer shadows the resizable flag
- where: src/engine/mix/debug/clone.ts:172 (clonedView)
- scenario: Give a resizable ArrayBuffer an own resizable property set to false, then clone a length-tracking Uint8Array over it. The fast path detects a fixed buffer and passes an explicit length to the cloned view. Resizing the cloned buffer leaves that view fixed at its original length, while a native clone tracks the new length. The growable check has the same issue for SharedArrayBuffer.
- evidence: read
- severity: low
- fix:
- size: function
- cause: reads overridable flags instead of intrinsic buffer getters
- confidence: sure

## Log compression drops named enumerable properties from array outputs
- where: src/engine/mix/debug/outputs.ts:81 (Baseline.push)
- scenario: Both solo and shared runs return an array with an own enumerable status property. Baseline treats the solo output as an append-only log and reconstructs it with slice, losing status. The shared output retains status, so the comparison reports a divergence even though both runs produced the same data.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: log compression assumes arrays have only indexed keys
- confidence: sure

## Snapshot fallback changes holes into entries and drops named array properties
- where: src/engine/mix/debug/outputs.ts:20 (plainCopy)
- scenario: A driver returns an array with a hole and a nested proxy that forces native cloning to fail. The fallback adds an own undefined entry for the hole, so checkDriver can miss a change from a hole to an explicit undefined. A named enumerable property on that array also disappears on the fallback path, hiding changes to that property.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fallback walks array positions instead of own enumerable keys
- confidence: sure

## A clone permanently retains scratch capacity for the largest input seen
- where: src/engine/mix/debug/clone.ts:19 (clone)
- scenario: Clone a large one-off log of shallow objects, then return to small records. The global scratch arrays have one slot per object in that log. Cleanup clears the references and resets the counter, but leaves both array lengths and their storage at the high-water mark indefinitely.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: shared scratch storage has no retention cap
- confidence: sure

## One uncloneable pose channel breaks aliases between cloneable channels
- where: src/engine/mix/debug/frame.ts:41 (copyPose)
- scenario: A watched pose has two channels pointing to the same plain object and a third channel holding a function. The whole-pose clone fails and the two plain channels are cloned independently, so the watcher's pose says they refer to different objects. Without the function, watching the same two channels preserves their shared identity.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fallback starts a fresh clone for each channel
- confidence: sure

## A scene implemented with private-field getters throws through the tracking wrapper
- where: src/engine/mix/debug/drivercheck.ts:130 (checkDriver)
- scenario: A class implements DriverScene with get frames() { return this.#frames; }. The scene works when accessed directly, but checkDriver reads the inherited getter with the tracking object as its receiver. That object has no private field, so checks throws before it plays the scene.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: wrapper changes the receiver of scene accessors
- confidence: sure

## A forward seek can replay a call from a later frame at the same mix time
- where: src/engine/mix/debug/drivercheck.ts:94 (run.seek)
- scenario: A restoring scene plays through the two-seek target, then pauses there and records a state change on a later held frame. The forward seek targets the earlier frame by its time. The seek implementation replays calls at or before that time, including the later held-frame change. The checker resumes with state from beyond the selected frame and compares it against the earlier baseline.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: time-only forward seek loses same-time frame boundaries
- confidence: sure

## The branch check can pick an unrelated future
- where: src/engine/mix/debug/drivercheck.ts:380 (seeksAgain)
- scenario: A scene or supplied tape already has a noncurrent branch before the check creates its fork. If that branch appears first, the checker switches to it and compares against the run containing the driver call. A driver and tape that correctly retained the checked future can fail.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: selects the first inactive branch without identifying the one just forked
- confidence: sure

## The pause check misses an extra entry in a bounded output log
- where: src/engine/mix/debug/drivercheck.ts:214 (checks)
- scenario: A driver exposes a ring buffer of its last 16 emissions. It incorrectly emits one additional entry on the transition to rate zero, then holds the log steady. The ordinary run stops extending the prior array when the ring starts overwriting entries, so cumulative is false. The pause check takes its reference after the erroneous entry has already landed and sees no difference on subsequent paused frames.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/outputs.ts
- size: design
- cause: append-only heuristic conflates bounded logs with per-frame output
- confidence: sure

## Files read

src/engine/mix/debug/clone.ts
src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/frame.ts
src/engine/mix/debug/outputs.ts

<!-- done: 11 findings, files read: 4 -->
