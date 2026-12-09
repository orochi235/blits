## Motion patches retain every channel name ever used
- where: src/values/motion/motion.ts:77 (MotionPatch constructor)
- scenario: An editor creates motion patches for dynamically named numeric channels as documents or entities are loaded, then disposes of their mixes and patches. Each new name and its one-element writes array stays in the module-wide Map after disposal, so memory grows with every distinct channel name used over the life of the editor.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unbounded strong interning of channel names
- confidence: sure

## Keyframes silently discard symbol channels
- where: src/values/motion/patch.ts:496 (keys)
- scenario: Define an output type with a unique-symbol numeric property and call keys with stops whose deltas set that property. The stops typecheck, but the snapshot omits the symbol, writes is empty and the patch's standalone sample has no such channel.
- evidence: read
- severity: low
- fix:
- size: design
- cause: string-only enumeration of keyof O
- confidence: sure

## A standalone keyframe sample exposes nested arrays held by the patch
- where: src/values/motion/patch.ts:466 (sampleKeys)
- scenario: Author stops for a numeric matrix channel, for example with x: [[0, 2]] at phase 0 and x: [[10, 12]] at phase 1. Sample at phase 0 and edit the returned x[0][0]. A second sample at phase 0 returns the edit, and later interpolation also uses it. The returned delta copies the outer array while retaining the stop's inner arrays.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: shallow copy at the standalone sample boundary
- confidence: sure

## Editing an authored nested keyframe value changes an existing patch
- where: src/values/motion/patch.ts:498 (keys)
- scenario: Build a keyframe patch from an editable list of matrix-valued stops, then update an entry of a source matrix to prepare a replacement patch. The old patch's endpoint and interpolated values change immediately because the snapshot and the built track both share the inner arrays with the editor's input.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: shallow copy at the keyframe snapshot boundary
- confidence: sure

## The keyframe sampler throws when passed as a callback
- where: src/values/motion/patch.ts:513 (keys)
- scenario: A host passes p.at from a keys patch to a helper that samples a typed Patch callback with phase, subject and setting arguments. The call typechecks, but a detached call sends undefined to builtOf, which reads its keys field and throws. The declared Patch.at signature permits this call without a receiver.
- evidence: read
- severity: low
- fix: src/types/patch.ts
- size: design
- cause: implicit receiver required by a receiver-free callback signature
- confidence: sure

## Unbounded glides accept an edge mode they cannot use
- where: src/values/motion/motion.ts:390 (glide)
- scenario: A fling configured with edge: 'stop' or edge: { reflect: 0.5 } still typechecks when a conditional scroll configuration omits bounds. glide validates the requested mode and then silently builds a plain coast, dropping it. The option type should require bounds when specifying an edge.
- evidence: read
- severity: low
- fix: src/types/motion.ts
- size: design
- cause: edge and bounds declared as independent options
- confidence: sure

## Files read

src/values/motion/motion.ts
src/values/motion/patch.ts

<!-- done: 6 findings, files read: 2 -->
