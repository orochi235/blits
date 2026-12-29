## A steep linear easing passes the f32 check when its endpoints remain distinct
- where: src/gpu/strays.ts:89 (pointsStray)
- scenario: Set an easing's input points at 0, 50%, 50.00000596046448%, and 100%, with outputs 0, 0, 1, and 1. The middle points are adjacent representable f32 phases and all endpoint comparisons agree. At the midpoint of that ramp the CPU easing gives 0.5, but the kernel's phase rounds to an endpoint and gives 0 or 1. A seek to that phase shows an endpoint instead of the middle of the transition.
- evidence: read
- severity: low
- fix: src/gpu/strays.ts
- size: function
- cause: compares lines at the same exact inputs without accounting for phase quantization
- confidence: sure

## A paged mix retains a meeting for every subject drop across all folded voices
- where: src/gpu/met.ts:129 (Met.mark)
- scenario: Keep a GPU animation running with a history store while recycling a subject by calling `mix.drop(subject)` and continuing to fold it. Every drop increments the global epoch, so every folded voice starts another meeting interval, including voices that never reach the dropped subject. With a store, `oldestFrame` always returns 0, so these entries accumulate in RAM for as long as the voices live even after the store has paged out the corresponding frames.
- evidence: read
- severity: medium
- fix: src/gpu/met.ts
- size: design
- cause: global drop epochs split per-voice history that is retained entirely in memory
- confidence: sure

## A persistent runner retains twin checks for transient runner combinations indefinitely
- where: src/gpu/twins.ts:277 (Twins.evidence)
- scenario: Cue a persistent shader first and render it at partial weight. Repeatedly cue, overlap, and retire freshly constructed shader patches writing the same channel, as in a long-running shader editor. Each new overlap adds a string key containing its new runner ID to the persistent runner's map. Retiring and collecting the temporary runner cannot remove that key. The map grows with every overlap in a development session, even when all the shaders agree.
- evidence: read
- severity: medium
- fix: src/gpu/twins.ts
- size: design
- cause: combination checks weakly track only their first runner and store the rest as permanent string IDs
- confidence: sure

## Staggered fade-ins can hide the heavier member of an opposite-angle role
- where: src/gpu/facing.ts:66 (misordered)
- scenario: Put constant, looping 180° and 0° keys in one role, both with weight 1, gain 1, and linear fade-ins of 1000 ms and 2000 ms starting at stagger delays 260 ms and 10 ms. Near 510 ms, the two subject weights cross. At 510.000005 ms the 180° member is heavier by 2.5e-9, enough for the CPU to choose its direction, while the GPU packs both fades to 0.25 and takes the equal-weight direction. The caller supplies two equal pre-fade weights to `misordered`, which allows the fold despite the opposite rotation.
- evidence: read
- severity: medium
- fix: src/gpu/eligible.ts
- size: function
- cause: the eligibility check compares pre-fade weights even when GPU rows multiply in different subject fades
- confidence: sure

## A partial-weight angle role can flip across the half-turn cut at a crossfade midpoint
- where: src/gpu/facing.ts:41 (anglesPart)
- scenario: Hold two keys in one 360° angle role at 170° and −170°, with crossfade weights 0.250000005 and 0.249999995. The CPU role average is just below +180°, so its half-weight contribution is about +90°. Both weights pack to 0.25, putting the GPU average exactly on the cut at −180° for a contribution of −90°. The fixed eligibility samples miss the discrepancy and the pair is never checked at its actual weights because its stops are only 20° apart along the short arc.
- evidence: read
- severity: medium
- fix: src/gpu/facing.ts, src/gpu/eligible.ts
- size: design
- cause: tests the half-turn cut at fixed weight ratios and checks actual weights only for antipodal stops
- confidence: sure

## Files read

src/gpu/facing.ts
src/gpu/met.ts
src/gpu/numbering.ts
src/gpu/reasons.ts
src/gpu/strays.ts
src/gpu/twins.ts
src/gpu/unread.ts

<!-- done: 5 findings, files read: 7 -->
