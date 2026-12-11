## Motion channels accept writes whose axis count or value type cannot fit the channel
- where: src/types/motion.ts:22 (ChannelFor)
- scenario: Given an output pose with `position: [number, number]`, `tween<Dot, Pose, [number, number, number]>('position', { from: [0, 0, 0], to: [1, 2, 3], ms: 100 })` typechecks. Selecting a channel checks only that its array contains numbers, so it admits a three-axis write to a two-axis channel. The same check admits a scalar tween writing intermediate values to a channel typed `0 | 1`. A channel should accept the widened values the motion can actually emit.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: channel selection checks scalar versus array instead of assignability of motion output
- confidence: sure

## The public Patch type permits a required state with no initializer
- where: src/types/patch.ts:266 (Patch.state)
- scenario: Cue a handwritten `Patch<Dot, Pose, { count: number }>` with `form: 'fn'`, `writes: ['x']`, and `at: (_phase, _subject, setting) => ({ x: setting.state.count })`, omitting `state`. This typechecks although the contract requires an initializer. The held record starts with undefined state and the first contributing read throws. The initializer requirement should apply to handwritten patches as it does to the factory.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: design
- cause: the initializer is unconditionally optional on Patch
- confidence: sure

## Watched poses still expose class methods on cloned Map and Set entries
- where: src/types/watch.ts:167 (Cloned)
- scenario: Watch a pose with a metadata channel of type `Map<string, Landmark>`, where `Landmark` is a class with own coordinate fields and a prototype method `distance()`. A watcher can typecheck `pose.landmarks.get('home')?.distance()`, but pose copying recursively copies the map values, turning the landmark into a plain object, so the call throws. The map's keys and values, and set elements, need to reflect the recursive clone.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: Cloned returns Map and Set types unchanged
- confidence: sure

## The shared watch entry types held as a boolean even for releases that omit it
- where: src/types/watch.ts:94 (Watched.held)
- scenario: A debugger using the shared registry on a page with an older blits copy reads that copy's entry and formats `entry.held.toString()`. The declaration allows the call, but the documented omitted field is undefined and the debugger throws. The type should expose that absence as it does for `knows` and `axes`.
- evidence: read
- severity: low
- fix:
- size: line
- cause: historical field omission is only expressed in prose
- confidence: sure

## A mutable vector remains writable through a supposedly read-only keyframe
- where: src/types/patch.ts:64 (Keyframe.delta)
- scenario: Build a `keys<Dot, Pose>` patch with a mutable tuple channel `xy: [number, number]`, then assign `p.keys![0]!.delta.xy![0] = 42`. The assignment typechecks. The original patch still reads the old value from its built tracks, while `{ ...p }` builds tracks from the edited stop and reads 42. The exposed stop type should prevent that edit.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: Readonly applies to the delta's channel properties but not to their geometry
- confidence: sure

## Registry history documentation omits the opt-out for unlisted mixes
- where: src/types/watch.ts:16 (Registry.history)
- scenario: Set `watched().history = { ms: 1000, tape }` with a `TapeMaker`, then create a standalone mix with `{ listed: false }` and no explicit history or transport. Following this property's description, a caller would expect the mix to inherit the tape and could rely on it for a backward seek. The history fallback skips unlisted mixes, as `MixOptions.listed` documents, so the tape is absent. The two declarations should describe the same eligibility.
- evidence: read
- severity: low
- fix:
- size: line
- cause: history eligibility documentation omits listed
- confidence: sure

## Files read

src/types/motion.ts
src/types/patch.ts
src/types/watch.ts

<!-- done: 6 findings, files read: 3 -->
