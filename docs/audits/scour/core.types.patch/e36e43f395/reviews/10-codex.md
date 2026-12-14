## A motion can write intermediate numbers into a literal-valued channel
- where: src/types/motion.ts:22 (ChannelFor)
- scenario: Declare an optional `mode?: 0 | 1` on a `last<0 | 1>()` channel used as a binary switch. `tween<Part, Pose>('mode', { from: 0, to: 1, ms: 100, ease: 'linear' })` typechecks because the channel's literals extend number. At full voice weight halfway through, the replacement channel receives 0.5, which the caller's pose type says cannot occur. Eligibility should require the channel to accept the widened motion output.
- evidence: read
- severity: medium
- size: design
- cause: channel compatibility checked in the wrong direction
- confidence: sure

## A motion for the wrong tuple width typechecks against a vector channel
- where: src/types/motion.ts:22 (ChannelFor)
- scenario: The documented `vec(3, sum())` position channel has three coordinates. After copying a two-coordinate tween into this kit, `tween<Part, Pose, [number, number]>('position', { from: [0, 0], to: [10, 20], ms: 100 })` still typechecks because the channel is any numeric array for this check. The motion supplies two coordinates to a three-axis fold. The declared channel and motion widths should have to agree.
- evidence: read
- severity: medium
- size: design
- cause: tuple arity erased by the numeric-array check
- confidence: sure

## A scalar keyframe track accepts vector path handles and silently ignores them
- where: src/types/patch.ts:70 (Keyframe.handles)
- scenario: With a pose containing scalar opacity and vector position, a caller can put the same valid vector handle array under `opacity` by mistyping the property name. The keyframe still typechecks and opacity follows its ordinary scalar interpolation. The mapped type should reject handles for scalar tracks, as the field's documented vector-only contract implies.
- evidence: read
- severity: low
- size: design
- cause: handle keys unrestricted by channel value type
- confidence: sure

## Read-only keyframe stops still expose writable vector coordinates
- where: src/types/patch.ts:64 (Keyframe.delta)
- scenario: After making a keyed patch for a `Vec<3>` position, a caller can assign `p.keys![0]!.delta.position![0] = 100` through the supposedly read-only stops. The original patch still plays the initial coordinate in its captured track, while a spread copy rebuilt from the same `keys` plays the edited coordinate. The type should prevent editing the stored geometry through `keys`.
- evidence: read
- severity: medium
- size: design
- cause: shallow Readonly leaves array-valued channels mutable
- confidence: sure

## A watched Map or Set still advertises methods on cloned class instances
- where: src/types/watch.ts:167 (Cloned)
- scenario: Extend the tested `Tint` class-valued pose to hold a palette as `Map<string, Tint>` in a replacement channel. A watcher can typecheck `pose.palette.get('accent')?.shifted(10)`. The copied Map keeps its kind, but its Tint value is plain data without `shifted`, so the call throws. The same loss of methods applies to Map keys and Set members.
- evidence: read
- severity: medium
- size: design
- cause: collection types returned without transforming their contents
- confidence: sure

## A cross-release registry entry can omit a supposedly required boolean
- where: src/types/watch.ts:94 (Watched.held)
- scenario: Debug a page with an older blits copy that predates `held` and a current copy. Both share the registry, so a current debugger can receive the older entry and assign its `held` to a boolean, or use it as a required boolean in its status model. The value is actually undefined, as the field's own comment allows. The declaration should express that older entry shape.
- evidence: read
- severity: low
- size: line
- cause: required field on a versioned protocol that permits absence
- confidence: sure

## The debugger registry documentation omits the listing opt-out
- where: src/types/watch.ts:8 (Registry)
- scenario: A debugger uses `watched().entries()` to discover every live mix and sets registry history so new standalone mixes can be scrubbed. A standalone mix made with the documented `{ listed: false }` option is absent and receives no default history, although the registry's type documentation promises both discovery and default history for that mix. Both promises should describe the opt-out.
- evidence: read
- severity: low
- size: line
- cause: registry contract omits listed:false
- confidence: sure

## Files read

src/types/motion.ts
src/types/patch.ts
src/types/watch.ts

<!-- done: 7 findings, files read: 3 -->
