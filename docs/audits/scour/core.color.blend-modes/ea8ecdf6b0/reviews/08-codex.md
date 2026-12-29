## Negative coverage can turn a blank color into a full-strength blend layer
- where: src/values/color/blend-modes.ts:76 (tagged)
- scenario: Multiply all four components of `oklab(0xffffff)` by -1, as can happen when a procedural opacity ramp crosses zero. Pass the result to `color(screen()).scale(value, 1)`. The fourth component, -1, is read as the multiply tag even though the negative lightness cannot occur in a folded layer. The fold flips the clamped axes and produces opaque white. Nonpositive coverage should leave the screen channel at rest.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: tag recognition ignores the blend payload
- confidence: sure

## Modified extreme channels still pass stock patch compatibility checks
- where: src/values/color/extremes.ts:33 (noteExtreme)
- scenario: Replace `merge` on a `min()` channel with `Math.max`, following the channel customization pattern in `test/engine/fold/channels.test.ts`. Cue a patch written for a separate stock `min()` into a kit using the modified channel. Both still pass the cue's compatibility check under the name `min`, and a contribution of 0.4 gives 1 instead of 0.4. The changed arithmetic should invalidate the stock compatibility label, as it does for vouched channels.
- evidence: read
- severity: medium
- size: line
- cause: extreme registration skips the stock kind snapshot
- confidence: sure

## A stepped ordered role can lay more than one layer
- where: src/values/color/stacked-modes.ts:189 (orderedRole)
- scenario: On `color(difference())`, wrap the original lerp with `(a, b, u) => original(a, b, u < 0.5 ? 0 : 1)` for a stepped handoff. Cue two equal-weight members of the same role, the second writing a previously folded two-layer pose. The custom lerp lands on its second input and preserves both layers. The final fold then spends two slots and composites both layers, even though the ordered channel promises one layer for the entire role.
- evidence: read
- severity: medium
- size: function
- cause: the custom lerp path bypasses one-layer normalization after the first member
- confidence: sure

## Files read

src/values/color/blend-modes.ts
src/values/color/extremes.ts
src/values/color/stacked-modes.ts

<!-- done: 3 findings, files read: 3 -->
