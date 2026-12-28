## A backward jump is merged into a following descent
- where: src/values/motion/easing/stretches.ts:48 (remapStretches)
- scenario: For a 100 ms pass over [0, 1000] with `{ linear: [0, [0.8, 0.5], [0.6, 0.5], 0] }`, the source rises to 800, jumps down to 600 at 50 ms, then descends to 0. The reported descending stretch runs from 800 to 0 over [50, 100], absorbing the instantaneous 800-to-600 crossing. A timeline consuming these stretches cannot identify the required zero-length crossing at 50 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: same-direction merging discards zero-length stretch boundaries
- confidence: sure

## Function remaps give the end of a hold to the wrong stretch
- where: src/values/motion/easing/stretches.ts:126 (sampled)
- scenario: Use `u => Math.min(4 * u, 1, 4 * (1 - u))` over a 100 ms pass and source window [0, 1000]. It reaches 1000 at 25 ms, holds until 75 ms, then descends. The first falling sample is at 385/512, and the search starts at 383/512 inside the hold. Ties in the search move its upper bound left, so the reported descending stretch starts near 74.805 ms while the source still holds. The hold is meant to stay with the preceding stretch through 75 ms, as it does for an equivalent packed linear easing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: extremum search resolves flat ties toward the beginning of the hold
- confidence: sure

## A slow ramp ahead can give a stationary function remap a negative speed
- where: src/values/motion/easing/easing.ts:210 (sideSlope)
- scenario: An owner with a 1000 ms pass over [0, 1000] uses `u => 0.005 * Math.max(0, u - 0.5) + 3.99 * Math.max(0, u - 0.75)`. At 499.96 ms the child clock is still holding. The two half-span slopes are about 0.001 and 0.005, so the agreement test accepts them and extrapolates a slope of about -0.001. The equivalent packed linear easing reports zero. The negative result also makes `childStands` report motion, which affects the owner's heading for its children.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: absolute agreement tolerance accepts a corner inside the sample span
- confidence: sure

## A packed step owner can report motion before it reaches the jump
- where: src/values/motion/easing/remap.ts:161 (childStands)
- scenario: With a 1000 ms owner pass over [0, 1000] and `{ steps: 2 }`, the last representable time before 500 ms is a real engine position returned by `ownTime(r, 0, true)`. At that position heading forward, the child clock is still on its zero plateau, but the fixed phase lookahead crosses 0.5 and reports that it is leaving by a jump. Only an actual change on departure from that position should count. This can report a moving heading on the same clock reading where the engine places the backward plateau edge.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed lookahead confuses a nearby jump with a jump at the current phase
- confidence: sure

## Checking a flat function remap can call its easing outside the pass
- where: src/values/motion/easing/remap.ts:161 (childStands)
- scenario: An owner has a 1000 ms pass over [0, 1000] with a callback that evaluates `Math.min(2 * u, 1)` on [0, 1] and throws for an out-of-range phase. Seek the owner to 999.99999999 ms and read its children's forward heading. The slope is zero on the final plateau, but `childStands` adds 1e-10 to the phase and calls the callback above 1. A callback that is valid over the whole documented input interval throws while the owner is still inside its pass.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the plateau probe is not limited to the easing domain
- confidence: sure

## Files read

src/values/motion/easing/easing.ts
src/values/motion/easing/monotone.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/stretches.ts

<!-- done: 5 findings, files read: 4 -->
