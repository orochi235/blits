## A packed ink motion desaturates a blended pose as soon as it starts
- where: src/values/color/lch.ts:70 (lchPair)
- scenario: Fold equal weights of opaque red and blue into the ink member of `vec([sum(), ink()])`, then use that packed pose as the start of a linear tween that changes only the scalar member. The ink member stores the average of the two chromas separately from the length of the summed hue vector. A sample just after launch substitutes that shorter length for the stored chroma and shows a duller purple. The same packed ink pose supplied as both endpoints should stay the same color through the tween.
- evidence: read
- severity: medium
- size: design
- cause: packed hue motion derives displayed chroma from the hue vector and reconstructs both quantities from one radius
- confidence: sure

## Retargeting an ink tween during an undershoot changes its current color contribution
- where: src/values/color/lch.ts:60 (lchPair)
- scenario: Tween from transparent to opaque red on `ink()` with an easing such as `u => u * (2 * u - 1)`, then retarget to opaque blue at one-quarter progress while another opaque ink voice is active. The original tween emits signed premultiplied red at coverage −0.125. At release the new tween keeps that coverage but treats its starting color as missing and borrows blue from the new destination. The other voice is now summed with negative blue instead of negative red before the new tween has made any progress. The handoff should keep the color contribution it sampled at release.
- evidence: read
- severity: medium
- size: function
- cause: hue-space tweens retain negative coverage but discard its premultiplied color when reading the start
- confidence: sure

## Retargeting a nearly neutral ink tween changes its hue at zero progress
- where: src/values/color/lch.ts:262 (solveLch)
- scenario: Tween from opaque red to opaque gray on `ink()` with linear easing. Just before arrival, while the sampled chroma is positive but below `GRAY`, retarget to opaque blue. At the new stretch's release frame, the solver reconstructs the same small chroma at blue's hue, so `read()` reports different OKLab components before the tween advances. A tween retarget promises to start at its sampled value, and the channel lerp itself preserves the start at zero progress.
- evidence: read
- severity: low
- size: function
- cause: the solver reconstructs the start from borrowed hue instead of preserving the sampled endpoint
- confidence: sure

## Files read
src/values/color/color.ts
src/values/color/lch.ts

<!-- done: 3 findings, files read: 2 -->
