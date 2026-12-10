## Bounded channels use the displayed rest to decide whether a voice has stopped contributing
- where: src/engine/fold/fold.ts:37 (restsAt)
- scenario: Use `sum({ bounds: [0.2, 1] })` for opacity, with one voice writing 0.4 and a second voice waiting to fade out at rest. With lanes disabled, when the second voice writes 0.2, `isRest` treats that delta as neutral and takes the voice out. The output drops to 0.4 even though the second voice still adds 0.2. Conversely, a second voice that lands at an actual zero delta can stay waiting. Pose rest is 0.2 after clamping, while contribution rest is 0.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: clamped pose rest reused for raw delta comparison
- confidence: sure

## A channel that copies a class instance cannot be at rest even with no voices
- where: src/engine/fold/fold.ts:39 (restsAt)
- scenario: Implement a custom channel whose rest is a point class instance, supplying the documented `copy` callback to construct an equivalent point for its in-place fold. With no voices, `atRest(subject)` folds a fresh copy of that instance. The comparison accepts neither reference identity nor structural equality for the two instances, so the mix reports that a pose made entirely of its channel rests is away from rest.
- evidence: read
- severity: medium
- fix: src/engine/fold/rest-equality.ts, src/types/channel.ts
- size: design
- cause: copied opaque rests have no equality contract
- confidence: sure

## An angle in a vector with a custom scalar member loses whole-turn rest equivalence
- where: src/engine/fold/fold.ts:41 (restsAt)
- scenario: Use `vec([angle(), customOffset])`, where `customOffset` is a custom additive number channel resting at 0. With two full-weight voices each contributing `[180, 0]`, the pose is `[-360, 0]`. It represents the same pose as `[0, 0]`, but `atRest` returns false. The custom axis prevents numeric registration of the vector, so rest detection never consults its recorded angle member.
- evidence: read
- severity: medium
- size: function
- cause: vector rest geometry depends on stock arithmetic registration
- confidence: sure

## A nested probe can drop a later voice from the outer fold when that voice starts keeping state
- where: src/engine/fold/fold.ts:394 (foldDetour)
- scenario: Keep lanes enabled and use a custom scalar channel that is ineligible for lanes. Cue a named-subject voice A and then an initially stateless, all-subject callback voice B writing that channel. When A is read for subject one, have it probe subject two. In that nested probe B calls `setting.keep` for subject two for the first time and becomes a per-subject voice. B is removed from the sharers list and the chain version changes. The outer fold resumes with its old subject-one chain, which has no B record, and its new sharers list, which also has no B. It returns a pose missing B's contribution.
- evidence: read
- severity: medium
- size: function
- cause: traversal refreshes sharers without refreshing the subject chain
- confidence: sure

## A stock vector stays eligible for GPU interpolation after an axis gets a custom lerp
- where: src/engine/fold/channels.ts:113 (numericOf)
- scenario: Create `axis = sum()` and `p = vec(2, axis)`, then replace `axis.lerp` with an eased lerp using `u * u`, before giving the vector to the engine. CPU keys from `[0, 0]` to `[8, 8]` use the axis callback and give `[2, 2]` at halfway. GPU channel selection still gets stock sum metadata and emits straight interpolation, giving `[4, 4]` instead of declining that channel. The vector's lerp function identity stays fixed while the callback it invokes changes.
- evidence: read
- severity: medium
- size: function
- cause: stock lerp validation does not check member lerps
- confidence: sure

## Files read

src/engine/fold/channels.ts
src/engine/fold/fold.ts

<!-- done: 5 findings, files read: 2 -->
