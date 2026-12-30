## Columns accepts a nullable channel alongside a numeric channel when the buffers are stored in a variable
- where: src/types/mix.ts:224 (Columns)
- scenario: In a mix with numeric x and a last channel label?: number | null, cue a patch that writes label: null. Store { x: new Float64Array(1), label: new Float64Array(1) } in a variable and pass it to pull. The type removes label, so structural assignment accepts the variable through its x field. The engine still processes label and cannot write null. The declared parameter should refuse the label buffer, as it does for an inline object literal.
- evidence: read
- severity: medium
- size: design
- cause: forbidden fields are omitted from the mapped type
- confidence: sure

## The around documentation promises a spatial bound when the signal weighs a different mix
- where: src/types/mix.ts:779 (Mix.around)
- scenario: Plot a dot at the center of a ball on a source mix and outside the ball on a receiver mix, then cue the receiver with source.around(ball) as the weight, as in test/engine/mix/signals/around.test.ts. The receiver gets the weight from the source's position and has no spatial bound. The documentation promises the equivalent of within on the receiver, which would exclude the dot based on the receiver's plot. Document which mix supplies positions and when an automatic bound is installed.
- evidence: read
- severity: low
- size: line
- cause: the documented automatic bound omits the same-mix requirement
- confidence: sure

## Columns accepts a channel that alternates between two vector widths
- where: src/types/mix.ts:230 (Columns)
- scenario: Use a replacement channel made by spreading last and adding rest: [0, 0], with pose field point: readonly [number, number] | readonly [number, number, number]. A patch can return a 2D or 3D point according to the subject. Probing can show either, but pull accepts a point buffer and reserves two positions per subject from the rest. The general pull path throws on the first 3D value, even if the buffer is large enough. The column type should exclude a union of distinct fixed widths.
- evidence: read
- severity: medium
- size: design
- cause: column eligibility checks array element type without checking conflicting tuple lengths
- confidence: sure

## BlendSpec accepts both ways of selecting subjects in one spec
- where: src/types/mix.ts:246 (BlendSpec)
- scenario: With two patches for the full subject type, call blend with a spec containing subjects: selected and target: isVisible. The broad overload accepts the inline spec and readSpec refuses the first member before the blend can play. BlendSpec can express the same exclusivity as NarrowTo so this error is reported at the call site.
- evidence: read
- severity: low
- size: design
- cause: both subject selection fields are inherited as independent options
- confidence: sure

## MixOptions accepts local history together with a shared transport
- where: src/types/mix.ts:148 (MixOptions.transport)
- scenario: When moving two existing mixes onto a common transport to share a clock, add transport to a mix's existing { history: { ms: 2000 } } options. The resulting options still typecheck, and construction throws before either mix can play. The options type can report the conflict at the call site because history belongs to the transport on that branch.
- evidence: read
- severity: low
- size: design
- cause: standalone history and shared transport are independent options
- confidence: sure

## The around documentation promises unit weight at the center with custom easing
- where: src/types/mix.ts:774 (Mix.around)
- scenario: Give a positive-radius ball a CSS linear easing with points [0, 0.5] to make its falloff peak at half weight. A subject at the center receives 0.5 because the read applies the clamped easing at 1. The documentation promises 1 there and only mentions ease(1) at radius zero. It should state the center rule for either radius.
- evidence: read
- severity: low
- size: line
- cause: the center is described using the default easing's endpoint
- confidence: sure

## Files read

src/types/mix.ts

<!-- done: 6 findings, files read: 1 -->
