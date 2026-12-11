## A named layered show cue drops the first layer's distinct name
- where: src/show.ts:217 (playKind)
- scenario: A kind returns two layers named "fill" and "rim", and the cue is named "intro". The synthetic boundary provides "intro", but only "rim" keeps its layer name. A later cue anchored to "fill" waits indefinitely. A distinct layer name can coexist with the cue boundary, as "rim" already does.
- evidence: read
- severity: medium
- size: line
- cause: unconditional name deletion on the first layer
- confidence: sure

## A motion ignores a show's length when the cue explicitly freezes after
- where: src/show.ts:208 (playKind)
- scenario: Give a show cue length 100 and freeze: 'after' and have its kind return a 500 ms tween, ignoring the factory length as a reusable kind can. The show removes the placement end, but Voice ignores freeze for motions. The tween keeps contributing past 100 ms. Motion voices should retain the length limit, as they already do when the same freeze is inherited from the show owner.
- evidence: read
- severity: medium
- size: line
- cause: explicit freeze strips the end even on a motion
- confidence: sure

## checkPatch can report nondeterministic output for two different starting states
- where: src/testing.ts:233 (checkPatch)
- scenario: Extend the state factory in test/values/motion/testing-runs.test.ts that assigns each new state an incrementing id so at returns that id as its channel value. Each at call is deterministic for its state. The checker compares outputs of runs with different ids and reports a different delta for the same state, although it already recognizes unequal starts when checking step.
- evidence: read
- severity: medium
- size: function
- cause: delta comparison has no equivalent-state check
- confidence: sure

## A named layered cue marks itself fully faded in as soon as it starts
- where: src/show.ts:230 (playKind)
- scenario: Give a named cue "intro" two layers and fade.in 100. An anchor of { of: 'intro', mark: 'in' } starts the next cue at intro's start while both real layers are still fading in. A single-layer intro with the same fade correctly starts the next cue 100 ms later.
- evidence: read
- severity: medium
- size: function
- cause: the named boundary has no relation to the layers' fade-in marks
- confidence: sure

## The shared-state checker writes into live shared memory
- where: src/testing/deep.ts:345 (sameStorage)
- scenario: A patch state holds a SharedArrayBuffer used for a worker's counters, and its default clone returns another wrapper over those bytes. While the checker probes for shared storage it flips all bits in byte 0. A worker can read the probe value or atomically store a new counter value before the checker flips the byte back, corrupting that new value. Checking state must leave concurrently used bytes alone.
- evidence: read
- severity: medium
- size: design
- cause: alias detection mutates application memory
- confidence: sure

## The checker accepts a clone that converts a resizable buffer to a fixed one
- where: src/testing/deep.ts:247 (equal)
- scenario: State uses a resizable ArrayBuffer to grow a sample queue, and a custom clone copies its bytes into a fixed ArrayBuffer. The checker compares bytes and accepts the clone, but the next step that calls resize works on live state and throws on projected state. It should compare the buffers' resizing capabilities as well as their current bytes.
- evidence: read
- severity: low
- size: function
- cause: snapshots and equality omit native buffer capacity and resize flags
- confidence: sure

## checkPatch samples motions without the supplied kit's channel configuration
- where: src/testing.ts:203 (checkPatch)
- scenario: A quaternion spring takes per-subject endpoints from an array-valued pose source. A kind built with spring<Row, Pose, number[]> can target the quaternion channel by type, even if the source supplies a three-axis rotation for the checked subject. The live motion's first sample rejects three axes for a quaternion. checkPatch validates the channel before sampling, while the axes are still unknown, then samples through a scratch Motions with no quaternion space and returns no problem.
- evidence: read
- severity: medium
- size: function
- cause: kit validation configures neither the scratch motion's space nor its scalar kind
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

<!-- done: 7 findings, files read: 9 -->
