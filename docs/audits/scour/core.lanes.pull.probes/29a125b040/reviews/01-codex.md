## A laned __proto__ channel writes the output object's prototype
- where: src/engine/lanes/pull/copyout.ts:45 (copier)
- scenario: Define a kit with a computed own `['__proto__']` vector channel and probe a subject into a fresh `{}` after the channel is running on lanes. The generated copier and its loop fallback assign through the inherited prototype setter, so the output acquires the sampled array as its prototype and lacks an own channel property. The general fold creates an own property before assigning.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: inherited setter used for a channel write
- confidence: sure

## Whole-pose probe history drops present NaN values
- where: src/engine/lanes/pull/probes.ts:183 (noterFor)
- scenario: After syncing, probe a subject whose `last<number>()` channel contributes `NaN`, then retarget from `'current'`. The numeric fast path stores the value, but `poseOf` calls `valueAt`, which interprets it as a missing channel. An exact-width vector with a NaN component similarly disappears in full. The retarget should receive the present sampled value, as it does when the pose is copied by key.
- evidence: read
- severity: low
- fix:
- size: function
- cause: present values collide with the absence sentinel
- confidence: sure

## Zero-width probe channels can overwrite the next subject's timestamp
- where: src/engine/lanes/pull/probes.ts:193 (noterFor)
- scenario: Use a kit ending with the optional empty vector `vec(0, last<number>())`. Probe subject A on two distinct frames and give B the next row. A subsequent probe of A that writes its second half with that channel absent writes the NaN absence marker one past A's row, replacing B's latest timestamp. B's next retarget can lose its most recent sample. The loop fallback writes this marker even for a present empty vector. Reading a missing zero-width channel through `valueAt` also invents an empty array rather than preserving absence.
- evidence: read
- severity: low
- fix:
- size: function
- cause: absence marker stored in a zero-width slot
- confidence: sure

## A bounded role leader loses its position in the lane fold
- where: src/engine/lanes/pull/gather.ts:67 (gatherRole)
- scenario: Cue a bounded quaternion voice in a role, an independent X-axis rotation, and then an unbounded Y-axis rotation in the same role. For a probed subject outside the first voice's bound, keep all three voices active on lanes. The bounds branch skips marking the first member, so `foldRole` applies the Y rotation after the X rotation. The general path counts the out-of-bound member at zero weight and applies Y before X. These products differ.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: bound rejection skips marking the first role member
- confidence: sure

## Probe history can keep object subjects alive through their sampled values
- where: src/engine/lanes/pull/probes.ts:193 (noterFor)
- scenario: In a mix with lanes disabled, use `last<Model>()` to return the class instance being probed as a channel value. Probe newly created subjects without an output object and let the host discard them. `copy` preserves the class instance by identity, so the mix's `other` array strongly retains the subject, whose weak-key chain entry in turn keeps the registered head alive. The row's finalizer therefore cannot release the value. Repeating this grows the retained subjects and rows even though object subjects are weakly keyed.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: strong snapshot storage defeats weak subject ownership
- confidence: sure

## Two array channels sharing an output buffer both end up with the last channel's values
- where: src/engine/lanes/pull/copyout.ts:18 (filled)
- scenario: Probe a subject with two laned two-element vector channels into `{ first: scratch, second: scratch }` with a two-element scratch array. When the channels should read `[1, 2]` and `[3, 4]`, both read `[3, 4]`. The copier chooses the same reusable array twice and never replaces either reference. The general fold has the same aliasing issue for reusable vector channels.
- evidence: read
- severity: low
- fix: src/engine/fold/fold.ts
- size: function
- cause: output reuse assumes unique ownership per channel
- confidence: sure

## Files read

src/engine/lanes/pull/copyout.ts
src/engine/lanes/pull/gather.ts
src/engine/lanes/pull/probes.ts
src/engine/lanes/pull/sample.ts
src/engine/lanes/pull/written.ts

<!-- done: 6 findings, files read: 5 -->
