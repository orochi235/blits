## Hand-written stateful patches typecheck with no state initializer
- where: src/types/patch.ts:266 (Patch.state)
- scenario: Declare a `Patch<string, { x: number }, { x: number }>` with `form: 'fn'`, `duration: 0`, `writes: ['x']`, and an `at` that returns `{ x: setting.state.x }`, then cue it and probe a subject. The patch type accepts the missing initializer, so the engine supplies undefined and the probe throws. The declaration should require the initializer as `patch()` already does.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: design
- cause: unconditional optional state initializer
- confidence: sure

## Watched map and set types preserve methods stripped from their entries
- where: src/types/watch.ts:167 (Cloned)
- scenario: Put a `Map<string, Mesh>` in an own-valued pose channel, with a `Mesh` class whose `render()` is a prototype method. Watch a probe and call `frame.probed[0]?.pose.meshes.get('main')?.render()`. This typechecks because `Cloned` returns the original map type, but the watcher receives a map whose values were cloned into plain records, so the call throws. Sets and class-valued map keys have the same typing gap.
- evidence: read
- severity: medium
- fix: src/types/watch.ts
- size: line
- cause: collection entry types bypass recursive cloning
- confidence: sure

## Older watched entries can return undefined from a required boolean property
- where: src/types/watch.ts:94 (Watched.held)
- scenario: Read an entry made by an older blits copy that omits `held`, as the property comment permits. A debugger can branch on `entry.held === false` or invoke `entry.held.toString()` through today's registry type, but it receives undefined, so the branch skips the free entry or the call throws. The shared entry type should model the missing field.
- evidence: read
- severity: low
- fix: src/types/watch.ts
- size: line
- cause: version-dependent field declared required
- confidence: sure

## The registry history contract omits the opt-out for unlisted mixes
- where: src/types/watch.ts:18 (Registry.history)
- scenario: Set `watched().history` before creating a mix with `listed: false`, no history, and no transport. The comment says this mix inherits the debugger default, but `historyFor` explicitly disables the fallback for that option. Code relying on the documented default will have no inherited tape for scrubbing.
- evidence: read
- severity: low
- fix: src/types/watch.ts
- size: line
- cause: documented fallback omits listed option
- confidence: sure

## A vector stop exposed as read-only can be edited and make a copied patch play differently
- where: src/types/patch.ts:64 (Keyframe.delta)
- scenario: Build `keys<string, { xy: [number, number] }>` with a final stop at `[10, 20]`. If `p.keys?.[1]?.delta.xy` is present, assign 99 to its first element, then spread `p` into a copy. The edit typechecks because `Readonly<Partial<O>>` only protects the property holding the tuple. The original continues to play its cached copy of the stop, while the spread patch rebuilds from the edited stop and ends at `[99, 20]`. The returned stop type should prevent this edit, as its contract says.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: design
- cause: shallow read-only typing for publicly exposed stop values
- confidence: sure

## Motion channel selection accepts the wrong number of axes for a fixed-width channel
- where: src/types/motion.ts:22 (ChannelFor)
- scenario: With a kit containing `rotation: quat()` and a two-axis position, accidentally select `'rotation'` in `spring<string, { rotation: Vec<4>; xy: Vec<2> }, Vec<2>>('rotation', { from: [0, 0], to: [5, 6] })`. The key type accepts it because both shapes are arrays. The motion throws when the quaternion space checks its axis count on first sampling. A fixed-width channel should accept only matching motion axes.
- evidence: read
- severity: medium
- fix: src/types/motion.ts
- size: design
- cause: channel selection checks array kind without tuple width
- confidence: sure

## Function patches can advertise the wrong number of velocity axes for a tuple channel
- where: src/types/patch.ts:331 (Velocities)
- scenario: A function patch writing a `Vec<2>` position returns `{ xy: [4, 5] }` from `at` and accidentally returns `{ xy: [20] }` from `velocity`. Both callbacks typecheck. Its handle reports a one-axis velocity for a two-axis position, and collecting it with a correctly shaped tagged velocity throws on the mismatched lengths. Fixed-width position channels should require one velocity component per axis.
- evidence: read
- severity: medium
- fix: src/types/patch.ts
- size: design
- cause: velocity mapping erases tuple width
- confidence: sure

## Keyframe handles accept scalar channels and are silently discarded
- where: src/types/patch.ts:70 (Keyframe.handles)
- scenario: Author a keyframe for `{ x: number; xy: [number, number] }` and accidentally put its vector control offset under `handles.x` instead of `handles.xy`. The keyframe type accepts it. Track building passes the handle to the scalar track, where `pathOf` returns null, and the intended curve is absent with no error. The handles type should reject keys for scalar channels.
- evidence: read
- severity: low
- fix: src/types/patch.ts
- size: design
- cause: handle keys are mapped over all channel types
- confidence: sure

## Files read
src/types/motion.ts
src/types/patch.ts
src/types/watch.ts
<!-- done: 8 findings, files read: 3 -->
