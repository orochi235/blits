## A custom ordered handoff can put several layers into one role
- where: src/values/color/stacked-modes.ts:189 (orderedRole)
- scenario: Wrap the lerp of color(difference()) with a step that calls the stock lerp at 0 until halfway and at 1 thereafter. Cue two equally weighted members of one role, giving the second a two-layer pose from that channel's merge. orderedRole collapses the first member and leaves the custom lerp in charge of the handoff. At the midpoint the stock lerp returns both layers of the second member, and the fold lays them both down. The role should occupy one layer even when a custom handoff selects a multilayer endpoint.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/rolefold.ts, src/engine/fold/vec/axes.ts
- size: function
- cause: only the first role value is collapsed
- confidence: likely

## Traveling a saturated additive layer introduces visible color under dodge
- where: src/values/color/blend-modes.ts:231 (additiveLayer)
- scenario: Merge two opaque blue contributions in color(add()), then use that pose at both ends of a halfway lerp. Scale the result at weight 1 through color(screen()) and lay it over black with an opaque white color(colorDodge()) pose above it. The lerp's OKLab round trip leaves small positive red and green axes, and the tagged screen fold keeps them. White dodge raises both to 1, rendering white. The same blue pose reused before the lerp renders blue.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: additive repacking skips the linear RGB zero-axis tolerance
- confidence: sure

## Equal signed norm contributions can leave a large residual
- where: src/values/color/extremes.ts:107 (norm merge)
- scenario: Cue four constant fully weighted contributions of +1, +1, −1, −1 to norm({ power: 16 }). The signed powers sum to zero, but the sequential merge yields roughly −0.12. Alternating the same contributions produces zero. Even with equal-amplitude inputs, rounding when storing the intermediate root creates a residual that the next roots amplify.
- evidence: read
- severity: medium
- fix: src/engine/fold/take.ts, src/engine/fold/vec/axes.ts
- size: design
- cause: the accumulator repeatedly takes and re-raises the root
- confidence: sure

## Files read

src/values/color/blend-modes.ts
src/values/color/extremes.ts
src/values/color/stacked-modes.ts

<!-- done: 3 findings, files read: 3 -->
