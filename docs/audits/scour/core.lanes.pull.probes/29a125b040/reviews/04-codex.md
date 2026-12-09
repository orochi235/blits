## Probe history can keep object subjects alive indefinitely
- where: src/engine/lanes/pull/probes.ts:72 (Probes.note)
- scenario: On a long-lived mix, cue an all-subject patch writing a `last<() => string>()` channel whose value is a formatter closing over the current object subject. Probe each transient subject once and then release the host's references to it. The sample keeps the function by reference in the mix-wide `other` array, the function retains the subject, and the subject keeps the chain head alive through the chain's WeakMap. The finalizer that would recycle the row and clear that reference can never run, so these subjects accumulate. Their probe history should become collectible with the subject.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: strong sample storage can retain the weak key needed to recycle its row
- confidence: sure

## Laned ink can throw while probing into a mutable output object
- where: src/engine/lanes/pull/copyout.ts:29 (filled)
- scenario: Cue an ink keys voice over many subjects and probe them across frames so the lane fills. Probe into an output object whose ink property holds a frozen five-number palette entry. The holder is mutable and has the declared output type, for example after calling `Object.freeze(out.ink)` without using its return value. The general path replaces the ink field with a fresh array before folding, but the laned copier attempts to write into the frozen array and throws. This also occurs with a nonfrozen palette entry shared with external code, where the lanes mutate the entry that the general path leaves intact.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the laned copier reuses arrays without checking the channel's reuse policy
- confidence: sure

## A role gives an omitted heading the rest of the vector's first axis
- where: src/engine/lanes/pull/gather.ts:153 (gatherInto)
- scenario: Use `vec([mul(), color(), angle()])` for scale, tint, and heading. On a populated lane, a role's keys member holds a single stop of `[1, ...oklab(0xff0000)]`, leaving the trailing heading at its rest under the wide vector's rules. With one contributing member at full weight, lanes fold a heading of 1 degree because the angle gather fills an omitted axis from the first rest component, which is the scale's 1. The general path uses the heading's own rest of 0.
- evidence: read
- severity: medium
- fix: src/values/geometry/turns.ts
- size: line
- cause: a per-axis fallback uses the first axis's rest
- confidence: sure

## A single role member can flatten a stacked color inside a short vector
- where: src/engine/lanes/pull/gather.ts:165 (gatherInto)
- scenario: Use `vec([color(overlay()), sum()])` and hold a two-layer color stack from another probe in the sole role member's single keys stop, leaving the vector's final scalar at rest. The general path fills the trailing scalar and folds both color layers. On a populated lane, gathering sends the short array through the vector's lerp at weight 1 to fill it, which invokes the stack's endpoint lerp and collapses the two layers into one. This changes the result of compositing the color over a background.
- evidence: read
- severity: low
- fix: src/values/geometry/turns.ts
- size: function
- cause: endpoint interpolation is used to pad a first member even when it changes its value
- confidence: sure

## Files read

src/engine/lanes/pull/copyout.ts
src/engine/lanes/pull/gather.ts
src/engine/lanes/pull/probes.ts
src/engine/lanes/pull/sample.ts
src/engine/lanes/pull/written.ts

<!-- done: 4 findings, files read: 5 -->
