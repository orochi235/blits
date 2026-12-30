## A custom ordered-role interpolation can put several layers back into one role
- where: src/values/color/stacked-modes.ts:197 (orderedRole)
- scenario: Give color(difference()) a step lerp such as (a, b, u) => u < 0.5 ? a : b. Cue a plain color and a previously folded two-white-layer difference pose in the same role at equal weights. The lerp selects the second pose at 0.5 and the role lays both white layers over black, yielding black. The role promises one layer for all its members, so the selected value should lay one white layer and yield white.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: only the first role value is collapsed when the channel overrides lerp
- confidence: sure

## Norm leaves a large residual when equal positive and negative voices cancel
- where: src/values/color/extremes.ts:107 (norm)
- scenario: Fold four full-weight voices writing 1, 1, -1, -1 through norm({ power: 40 }). Their signed powers sum to zero. The CPU fold gives about -0.445, while cueing the same four voices in alternating sign order gives zero. All four contributions have the same magnitude, so this is distinct from the documented loss of a quieter contribution.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: converting the running sum back through the root after each contribution amplifies accumulated rounding near cancellation
- confidence: sure

## A tween's negative coverage can render as a multiply layer
- where: src/values/color/blend-modes.ts:76 (tagged)
- scenario: On color(), tween from [0, 0, 0, 0] to oklab(0xffffff) with ease: u => 6 * u * u - 5 * u. At half the duration, Moving.read returns the signed sample [-1, 0, 0, -1]. Pass that value to toHex over 0x808080 to preview the motion. The fourth number is read as the multiply tag, which doubles the backdrop's linear red channel. The sample has no visible coverage and should leave the backdrop as it was, as the mix's contribution path does.
- evidence: read
- severity: low
- fix:
- size: line
- cause: tag detection accepts signed OKLab samples as folded layers
- confidence: sure

## Files read

src/values/color/blend-modes.ts
src/values/color/extremes.ts
src/values/color/stacked-modes.ts

<!-- done: 3 findings, files read: 3 -->
