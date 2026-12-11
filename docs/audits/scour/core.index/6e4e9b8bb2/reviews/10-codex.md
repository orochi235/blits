## A named layered cue discards its first layer's distinct name
- where: src/show.ts:217 (playKind)
- scenario: An "intro" cue makes layers named "glow" and "slide". A later show cue starts with "glow" → the anchor remains unresolved because the first layer loses its name. The synthetic boundary already owns "intro", so "glow" should remain available just like "slide".
- evidence: read
- severity: medium
- fix:
- size: line
- cause: first layer's name is deleted without testing for collision
- confidence: sure

## Equivalent step runs are flagged when each uses its own state as the keep owner
- where: src/testing.ts:246 (checkPatch)
- scenario: A patch makes a fresh state object and its step uses `setting.keep(state, () => ({ count: 0 }))` to hold a per-run scratch value, incrementing the count each step. Both runs end with equal state and equal counts → the checker reports nondeterministic stepping because the owner objects from the two runs have different identities. Corresponding owners in independent runs should compare through their relationship to the state.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: owner identity compared across independent state graphs
- confidence: sure

## The history round trip can lose private state without a diagnostic
- where: src/testing.ts:336 (checkPack)
- scenario: A patch uses a Counter with a private count, correctly clones it, packs the count, and accidentally unpacks every record to a fresh Counter(0). A count of 7 silently comes back as 0 → the checker accepts the round trip because both instances have the same prototype and own properties. Repacking the restored state would expose the lost value.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: restored records are compared only by inspectable properties
- confidence: sure

## A clone that changes the original private state can pass the packed-data check
- where: src/testing.ts:302 (checkClone)
- scenario: A Counter's clone consumes its private count using a method that resets it, then constructs a fresh Counter from the now-reset count. Both instances pack to 0 → the clone check passes even though the original held 7 before the call. The private-state baseline should come from before cloning.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: packed baseline captured after invoking clone
- confidence: sure

## A clone can freeze its original state without a diagnostic
- where: src/testing.ts:293 (checkClone)
- scenario: A clone helper accidentally freezes the state argument while preparing an immutable copy and returns a distinct object with the same fields. The checker accepts it → the next step attempting to increment an original field can throw. Checking the original against its snapshot should include descriptor and extensibility changes.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: source mutation check ignores descriptors and extensibility
- confidence: sure

## Packing can freeze live state without a diagnostic
- where: src/testing.ts:322 (checkPack)
- scenario: A pack hook freezes its argument before making a plain record, and unpack correctly recreates its values. The checker reports no change → the next live step can fail when it tries to write the frozen state. The pack mutation check should detect changed descriptors or extensibility.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: source mutation check ignores descriptors and extensibility
- confidence: sure

## One warning on a mix suppresses a different warning on that mix
- where: src/warn.ts:18 (warnOnce)
- scenario: In development, cue a short voice using the supported legacy `locus` field before the first sync, then sync at a timestamp past its end. The deprecation warning uses the mix as its key → the separate warning explaining why the voice never appeared is suppressed. Each condition should have its own once-only key.
- evidence: read
- severity: low
- fix: src/engine/voice/cue.ts, src/engine/mix/move.ts
- size: function
- cause: warning deduplication omits the diagnostic identity
- confidence: sure

## The standalone setting can promise state and host values it never received
- where: src/testing.ts:26 (setting)
- scenario: Follow the README's standalone `at` example for a patch with `{ count: number }` state, passing `setting({ weight: 0.5 })`. The call typechecks because the expected setting type supplies the state generic → `at.state.count` throws because the helper filled state with undefined. The helper's types should require the state and host whenever the supplied type excludes undefined.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: optional fields back required generic values with undefined casts
- confidence: sure

## A motion sample bypasses the kit's shape validation
- where: src/testing.ts:203 (checkPatch)
- scenario: Supply a quaternion kit and a spring whose per-subject endpoints return imported rotation arrays typed as `number[]`. A subject loading a three-component rotation gets through the scratch sample, which has no channel space → a normal mix throws on that subject's first read because the quaternion space requires four axes. The checker should apply the kit's channel configuration to its private scratch motion.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: scratch motion is sampled without the configured channel space
- confidence: sure

## The shared-buffer alias test can corrupt a concurrent writer's update
- where: src/testing/deep.ts:351 (sameStorage)
- scenario: A patch-library test checks a state wrapped around a live SharedArrayBuffer while a worker publishes a new byte. If that store lands between the probe XOR and its restoring XOR, the latter flips the worker's new value → the checker leaves application data changed. The alias check needs to preserve concurrent writes.
- evidence: read
- severity: low
- fix:
- size: design
- cause: mutating storage probe assumes exclusive access
- confidence: sure

## State graph checks can overflow the call stack on a long linked structure
- where: src/testing/deep.ts:367 (sharedIn)
- scenario: A state factory builds a linked sequence of thousands of samples for a recorded animation and returns a fresh sequence each time. The initial shared-state check recurses once per link → it can report a spurious state callback exception, and later equality checks can throw outside the callback wrapper. The graph walks should handle long chains iteratively, as the snapshot walk already does.
- evidence: read
- severity: low
- fix:
- size: function
- cause: recursive graph traversal grows the JavaScript stack with graph depth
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

<!-- done: 11 findings, files read: 9 -->
