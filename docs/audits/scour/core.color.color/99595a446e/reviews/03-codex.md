## Pin light documents the wrong threshold for light layers
- where: src/values/color/stack-rules.ts:113 (pinLight)
- scenario: A linear channel with base 0.2 and layer 0.6 stays at 0.2 because the light branch uses max(0.2, 2 × 0.6 − 1). The documented comparison against twice the layer instead predicts 1.2, or white after clipping.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing offset in the documented light branch
- confidence: sure

## Color dodge's white-layer description omits the black-base exception
- where: src/values/color/stack-rules.ts:41 (colorDodge)
- scenario: A fully weighted white dodge layer over black leaves black. Over a saturated base, any zero channel likewise stays zero instead of blowing out to white as documented.
- evidence: read
- severity: low
- fix:
- size: line
- cause: documented white endpoint omits base precedence
- confidence: sure

## Color burn's black-layer description omits the white-base exception
- where: src/values/color/stack-rules.ts:50 (colorBurn)
- scenario: A fully weighted black burn layer over white leaves white. Over a saturated base, any full-intensity channel likewise stays full instead of burning to black as documented.
- evidence: read
- severity: low
- fix:
- size: line
- cause: documented black endpoint omits base precedence
- confidence: sure

## A neutral ink voice can turn two cancelling hues into a vivid color
- where: src/values/color/color.ts:103 (inked)
- scenario: Give equal weights to [0.6, 0.15, 0, 1], [0.6, -0.15, 0, 1], and oklab(0x808080). The first two hue vectors cancel. The neutral RGB conversion leaves a small positive b component above the 1e-9 cutoff even after dividing by the total weight. The displayed ink then uses the gray conversion's residual hue at about 0.10 chroma. The neutral voice should leave the cancellation gray.
- evidence: read
- severity: medium
- fix: test/ink.test.ts
- size: function
- cause: neutral conversion residue participates in the hue sum
- confidence: sure

## A spring launched from gray drops velocity across the target hue
- where: src/values/color/lch.ts:113 (closedLch)
- scenario: Start an ink spring at [0.6, 0, 0, 1] toward [0.6, 0.2, 0, 1] with velocity [0, 0, 0.4, 0] and settle 0. The gray start borrows the target's hue of zero. Projection gives zero chroma velocity, and the low-chroma guard sets hue velocity to zero, so the spring starts with zero b velocity instead of 0.4.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: projection into a target-selected basis at zero chroma
- confidence: sure

## A custom easing can replace its tween's color endpoints while they are in use
- where: src/values/color/lch.ts:134 (closedLch)
- scenario: Use a custom ease on a red-to-blue ink tween that reads a running green-to-yellow ink spring in another mix before returning u. Reading the spring calls closedLch and overwrites the shared PAIR. The outer eased solver reads its start and goal after calling the ease, so it interpolates using the spring's endpoints instead of the tween's.
- evidence: read
- severity: low
- fix:
- size: function
- cause: shared endpoint scratch held across user callback
- confidence: sure

## Files read

src/values/color/color.ts
src/values/color/lch.ts
src/values/color/stack-rules.ts

<!-- done: 6 findings, files read: 3 -->
