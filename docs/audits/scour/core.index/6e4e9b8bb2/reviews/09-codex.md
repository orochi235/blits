## The clone check can consume a pack mutation before the pack check looks for it
- where: src/testing.ts:253 (checkPatch)
- scenario: Give checkPatch a state factory returning { count: 0 }, no step, a clone that copies count, and pack that increments count from 0 to 1 before returning it, paired with an unpack that restores count. The clone check packs both states and sees equal data. The subsequent pack check reuses the already-mutated original, so it reports no problem even though packing fresh state changes it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: serialization checks share the same mutable sample
- confidence: sure

## checkPatch loses the kit's channel configuration when it initializes a motion
- where: src/testing.ts:203 (checkPatch)
- scenario: Check a tween on a quaternion channel with a four-element pose tuple and a tween value type of a three-element tuple. ChannelFor accepts the channel because both values are arrays. The unconfigured scratch motion accepts the three consistent axes and checkPatch returns no problem. In a mix, cue applies the quaternion space to the motion and the first probe refuses the three-axis value.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: kit validation and scratch motion initialization use different motion instances
- confidence: sure

## Endless function patches are checked only at zero elapsed time
- where: src/testing.ts:206 (checkPatch)
- scenario: Give checkPatch an endless patch that uses the documented setting.elapsed to drive its output and accidentally writes an undeclared channel after 100 ms. The checker invokes it only with elapsed 0, even with 30 elapsed step intervals, and returns no problem. A mix continues to pass phase 0 while advancing elapsed, so it reaches the stray write during ordinary playback.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: sample elapsed time is derived exclusively from phase
- confidence: sure

## A cue-level freeze removes a motion's scheduled end even though the motion cannot freeze
- where: src/show.ts:208 (playKind)
- scenario: Play a kind returning a tween with a 500 ms run in a cue with length 100 and freeze 'after'. The same tween with freeze inherited from the show keeps its 100 ms placement limit. With the cue-level freeze, play discards the end and the engine ignores the motion's freeze, so the tween continues contributing beyond 100 ms without freezing.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: explicit freeze bypasses the motion exception used for inherited freeze
- confidence: sure

## Naming a layered cue drops the first layer's distinct name
- where: src/show.ts:217 (playKind)
- scenario: A kind returns layers named 'body' and 'glow' inside a cue named 'intro'. A later cue anchored after 'body' never starts, while one anchored after 'glow' resolves. A separate boundary already carries 'intro', so the distinct layer names should both remain resolvable as they are when the cue has no name.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: unconditional name deletion for the first layer
- confidence: sure

## The public show type lets a cue specify two incompatible ways to end
- where: src/show.ts:162 (check)
- scenario: A typed Show with a 100 ms length and a numeric end on the same kind cue compiles and throws when passed to play. So does a kind cue with an end and freeze 'after'. These are incompatible scheduling modes the public cue type can distinguish before the show is played.
- evidence: read
- severity: low
- fix: src/types/show.ts
- size: design
- cause: mutually exclusive scheduling fields are independently optional
- confidence: sure

## The patch checker misses mutations of data attached to callable objects
- where: src/testing/deep.ts:179 (snapshot)
- scenario: Use a subject with a helper created by Object.assign(() => 1, { calls: 0 }), and have a patch increment subject.helper.calls while returning a constant delta. snapshot retains the live helper by reference and equal compares it by identity, so checkPatch misses the subject mutation. The same missing traversal lets a custom clone share a mutable callable field in state.
- evidence: read
- severity: low
- fix:
- size: function
- cause: function values are treated as opaque identities
- confidence: sure

## Shared-buffer alias detection temporarily writes a live byte
- where: src/testing/deep.ts:351 (sameStorage)
- scenario: Check a custom clone using structuredClone on the SharedArrayBuffer-backed state supported by the checker, while a worker reads or writes byte zero of the shared buffer. The alias probe publishes an inverted byte the worker can read. If the worker writes before the second XOR, the probe also inverts the worker's new value instead of preserving it.
- evidence: read
- severity: low
- fix:
- size: design
- cause: alias probe mutates shared storage and restores it with a second XOR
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

<!-- done: 8 findings, files read: 9 -->
