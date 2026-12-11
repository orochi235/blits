## A handwritten patch can promise initialized state and receive undefined
- where: src/types/patch.ts:266 (Patch.state)
- scenario: A caller implements a Patch with state type `{ x: number }` and an `at` that returns `{ x: setting.state.x }` but forgets the initializer. The object satisfies Patch and cues, then its first probe throws because the engine supplies undefined. The declaration should require the initializer for the same state types that PatchState requires it for in the factory.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: design
- cause: unconditional optional initializer
- confidence: sure

## Watched maps and sets retain element methods in their declared clone types
- where: src/types/watch.ts:167 (Cloned)
- scenario: A custom channel exposes a Map from IDs to class instances with a method such as `label()`. In a typed watch callback, `pose.items.get(id)?.label()` typechecks. The watcher clone rebuilds the map and clones the instances as plain objects, so a present entry throws when the consumer calls the missing method. ReadonlySet entries and object-valued Map keys have the same mismatch.
- evidence: read
- severity: medium
- size: design
- cause: collections bypass recursive clone typing
- confidence: sure

## A motion that returns both scalar and vector values can cue on a scalar channel
- where: src/types/motion.ts:22 (ChannelFor)
- scenario: Cue the `tween<Part, Pose, number | number[]>('x', ...)` from the nested duration callback test in `test/values/motion/motion-initialization.test.ts`, with `x` a sum channel. Its endpoints return numbers for part a and one-element arrays for part b. Both subjects pass the same axis-count check, but once the patch is cued a probe of b throws for producing an array. ChannelFor accepts x because its conditional distributes over V, so it tests x against the union of possible shapes instead of requiring it to accept every shape. The standalone motion in the test can sample both shapes.
- evidence: read
- severity: medium
- fix: src/values/motion/motion.ts
- size: design
- cause: distributed value-shape check
- confidence: sure

## Keyframe vector stops can be changed through the public read-only stop list
- where: src/types/patch.ts:64 (Keyframe.delta)
- scenario: Create a keys patch with mutable `number[]` position values, as used by the vector motion examples, and write `p.keys![1]!.delta.position![0] = 10`. The write typechecks because only the outer delta is readonly. The original patch's built tracks still use their copies of the old coordinates, while a spread copy rebuilt from the exposed stops uses 10.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: design
- cause: shallow readonly on stop deltas
- confidence: sure

## A handle on a scalar keyframe channel is silently ignored
- where: src/types/patch.ts:70 (Keyframe.handles)
- scenario: Add `handles: { gain: { out: [0.5] } }` to the first stop in the documented numeric gain pulse in `site/src/pages/patch.mdx`. The public keyframe type accepts the handle, but pathOf returns null for the numeric track and the pulse uses the original interpolation. The type should reject handles on channels whose values are scalar.
- evidence: read
- severity: low
- size: line
- cause: handle keys are unrestricted across channel types
- confidence: sure

## Watched.held is required even on registry entries from releases that lack it
- where: src/types/watch.ts:94 (Watched.held)
- scenario: Load a mix from the revision before f9fe9eff7 alongside a current debugger. Both share the watch/1 registry. A debugger can forward `entry.held` to an API requiring a boolean, for example by serializing `{ held: entry.held }` for a debugger UI, yet the old entry supplies undefined and serialization drops the field. The declared type should expose the missing value that the shared registry and the field's own comment permit.
- evidence: read
- severity: low
- size: line
- cause: legacy field declared required
- confidence: sure

## The registry history contract omits the opt-out for unlisted mixes
- where: src/types/watch.ts:20 (Registry.history)
- scenario: Set `watched().history` and make a standalone mix with `{ listed: false }` and no history. The Registry.history documentation says it applies because neither history nor transport was named, yet historyFor intentionally skips the registry default for this documented option, so the mix cannot seek back using the expected tape.
- evidence: read
- severity: low
- size: line
- cause: documented default omits listed option
- confidence: sure

## A watched Node Buffer is typed as keeping Buffer methods after cloning
- where: src/types/watch.ts:169 (Cloned)
- scenario: Record a Buffer-valued channel in a watched mix in Node. The repository already exercises Buffer copying in `test/engine/mix/debug/clone.test.ts`. Cloned preserves the full Buffer type, so a watcher can call `pose.bytes.readUInt16LE(0)`. The watcher clone uses the view's built-in Uint8Array brand and produces a Uint8Array, where that method is absent.
- evidence: read
- severity: low
- size: design
- cause: clone typing preserves typed-array subclasses
- confidence: sure

## Files read

src/types/motion.ts
src/types/patch.ts
src/types/watch.ts

<!-- done: 8 findings, files read: 3 -->
