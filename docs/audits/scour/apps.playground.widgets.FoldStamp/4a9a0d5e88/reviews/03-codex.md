## The last-rule stamp ignores the requested weight
- where: apps/playground/src/widgets/FoldStamp/curves.ts:34 (stampCurves)
- scenario: Select last in Controls and move weight from 1 to 0. The image stays identical and still shows the incoming voices replacing the held value. The control and image description indicate the stamp should show the fold at the selected weight, with every voice leaving the held value alone at 0.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the last-rule branch substitutes a weight sweep for the selected weight
- confidence: sure

## Glowing strokes are composited as one group before additive blending
- where: apps/playground/src/widgets/FoldStamp/stamp.ts:75 (stampSvg)
- scenario: Render a glowing sum stamp at weight 0. Every path falls on the same diagonal, but the paths composite normally within their shared SVG group, so later hues cover earlier ones. Plus-lighter applies to the completed group, leaving coincident strokes without the additive light promised by the glowing option.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: blend mode is set on the enclosing group instead of each stroke
- confidence: sure

## The last-rule sweep shows the wrong switch point for the default mix
- where: apps/playground/src/widgets/FoldStamp/curves.ts:77 (gateCurves)
- scenario: With a held value of 0.5, an incoming last voice of 0.75, and a weight of 0.25, the sweep shows 0.5. The default mix already switches to 0.75 at any positive weight. The curve also draws a short diagonal at the sampled transition, implying intermediate values for a discrete switch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the sweep uses the channel's interpolation rule in place of the mix's contribution gate
- confidence: sure

## Empty grid cells become filled dots on wide stages
- where: apps/playground/src/widgets/FoldStamp/grid.ts:39 (gridSvg)
- scenario: Render a 64-column stage with a NaN cell in the flow diagram's 96 px SVG. The ring radius rounds to 0.4 px while the stroke defaults to 1 px, covering its entire interior. The documented empty ring appears filled and takes up more space than a known-value dot.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the empty-ring stroke width is fixed while the radius shrinks with the cell pitch
- confidence: sure

## Extreme finite grid values can generate an invalid fill color
- where: apps/playground/src/widgets/FoldStamp/grid.ts:40 (gridSvg)
- scenario: Render a two-cell stage with values -1e308 and 1e308. Both pass the finite filter, but the range overflows and the high cell evaluates Infinity divided by Infinity. Its fill becomes hsl(NaN 95% 66%) instead of the high end of the ramp.
- evidence: read
- severity: low
- fix:
- size: line
- cause: finite extrema can produce a nonfinite difference
- confidence: sure

## Large grids can throw before rendering any cells
- where: apps/playground/src/widgets/FoldStamp/grid.ts:26 (gridSvg)
- scenario: Call the exported gridSvg with a 512 by 512 grid of finite values. Spreading 262144 values into Math.min can exceed the JavaScript engine's argument limit, throwing a RangeError before producing SVG.
- evidence: read
- severity: low
- fix:
- size: function
- cause: extrema are computed by passing one function argument per cell
- confidence: sure

## Files read

apps/playground/src/widgets/FoldStamp/FoldStamp.module.css
apps/playground/src/widgets/FoldStamp/FoldStamp.stories.module.css
apps/playground/src/widgets/FoldStamp/FoldStamp.stories.tsx
apps/playground/src/widgets/FoldStamp/FoldStamp.tsx
apps/playground/src/widgets/FoldStamp/curves.ts
apps/playground/src/widgets/FoldStamp/grid.ts
apps/playground/src/widgets/FoldStamp/index.ts
apps/playground/src/widgets/FoldStamp/stamp.ts

<!-- done: 6 findings, files read: 8 -->
