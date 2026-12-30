## A saved pull buffer can include a nullable channel
- where: src/types/mix.ts:224 (Columns)
- scenario: A mix has `x: number` and `selection?: number | null`, with `last<number | null>()` for the selection. Allocate `const columns = { x: new Float64Array(1), selection: new Float64Array(1) }` for reuse, cue a replacement that writes null, then pass the buffers to `pull`. The variable typechecks because the mapped type removes the selection key and x matches. `columnsOf` still walks both keys, and off lanes `writeValue` throws on the present null. The type should refuse the known ineligible key even on a reused buffer object.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: omitted keys allow structural assignment
- confidence: sure

## The around contract promises unit weight for a custom easing that attenuates the center
- where: src/types/mix.ts:774 (Mix.around)
- scenario: Use `mix.around({ x: 0, y: 0, r: 10 }, { ease: u => u * 0.5 })` as a weight and probe a subject plotted at the center. The doc says the weight is 1 there. The reader instead applies the custom easing at 1, returning 0.5. Document the clamped easing result at the center, as the comment already does for radius zero.
- evidence: read
- severity: low
- fix:
- size: line
- cause: default linear endpoint stated for custom easings
- confidence: sure

## The around contract describes automatic bounds for voices that cannot take them
- where: src/types/mix.ts:778 (Mix.around)
- scenario: Plot a subject inside a ball on mix A and outside it on mix B, then cue a B voice with `weight: A.around(ball)`. The signal types allow this and the voice contributes at the weight read from A. The doc says a voice it weighs is bounded as if cued with `within: ball`, which on B would exclude that subject using B's plot. Clarify that the automatic bound applies on the originating mix, and for blend alternatives only when their share at selector value zero is zero.
- evidence: read
- severity: low
- fix:
- size: line
- cause: automatic bounds described without ownership and blend conditions
- confidence: sure

## A projection calls a pose exact when it holds a moving ball's current geometry
- where: src/types/mix.ts:159 (Doubt)
- scenario: Use an off-lane mix with a steady patch writing x weighted by `mix.around(ball)`. Plot a subject halfway from the ball's center to its edge and project ahead before the host moves the ball. The projection uses today's geometry and contributes a positive weight, but `assess(subject).x` reports exact. If the host has moved the ball away by that time, the live read has no contribution. This external input has no recorded future and should meet the declared definition of held. The signal's ball dependency is tracked separately from the input flag that the doubt calculation checks.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/doubt.ts
- size: function
- cause: doubt calculation omits spatial signal dependencies
- confidence: sure

## Files read
src/types/mix.ts

<!-- done: 4 findings, files read: 1 -->
