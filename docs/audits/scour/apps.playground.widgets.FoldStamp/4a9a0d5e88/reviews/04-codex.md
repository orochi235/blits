## The last stamp switches at half weight, while the playground mix switches at any positive weight
- where: apps/playground/src/widgets/FoldStamp/curves.ts:77 (gateCurves)
- scenario: A last voice writing 0.8 over a held 0.5 at weight 0.3 wins in the playground mix, but the stamp's sweep shows 0.5 there. The sweep calls the channel's value interpolator, whose midpoint step is separate from the mix's stock gate (`on = Number.MIN_VALUE, off = 0`).
- evidence: read
- severity: medium
- fix:
- size: function
- cause: value interpolation used as a fold gate
- confidence: sure

## The last stamp ignores its requested weight
- where: apps/playground/src/widgets/FoldStamp/curves.ts:34 (stampCurves)
- scenario: Select last in Controls and move Weight from 1 to 0, or let the strongest last voice in the flow diagram fade all the way out. The SVG is identical at both weights, even though the prop promises to show the fold at the supplied weight and the image alt text reports the selected weight. The weight-sweep view needs an indication of the current weight if it is used for weighted stamps.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/FoldStamp/stamp.ts, apps/playground/src/widgets/FoldStamp/FoldStamp.tsx
- size: function
- cause: the weight-sweep branch drops the requested weight
- confidence: sure

## The glowing style composites entire groups, so overlapping curves do not add light to each other
- where: apps/playground/src/widgets/FoldStamp/stamp.ts:76 (stampSvg)
- scenario: In Controls, set sum to weight 0 and use the glowing line with hue encoding. Every curve shares the diagonal. The paths composite normally inside their group, letting the last hues dominate, and plus-lighter combines the completed group with the halo as a whole. The paths should add light individually where they overlap.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: blend mode applied to the curve group
- confidence: sure

## Tall grid stamps are forced into a square
- where: apps/playground/src/widgets/FoldStamp/grid.ts:18 (gridHeight)
- scenario: A one-column, eight-row dots stage yields a 48-by-48 flow thumbnail with a thin column of tiny dots surrounded by blank space. The documented stage proportions with a minimum height-to-width ratio call for a tall strip. The square cap defeats that layout and shrinks the dots.
- evidence: read
- severity: low
- fix:
- size: line
- cause: an upper aspect-ratio cap in addition to the minimum
- confidence: sure

## Missing values become solid dots in dense supported grids
- where: apps/playground/src/widgets/FoldStamp/grid.ts:39 (gridSvg)
- scenario: In a 64-by-64 dots stage, the flow diagram draws the image at SVG width 96. An empty cell's ring radius rounds to 0.4 SVG units and the default stroke is 1 unit wide, so the stroke fills the hole and the missing value renders as a solid dot. The ring stroke needs to shrink with the cell pitch.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fixed ring stroke width
- confidence: sure

## A finite delay can render as a missing dot when the range overflows
- where: apps/playground/src/widgets/FoldStamp/grid.ts:40 (gridSvg)
- scenario: A two-subject stagger expression returns -1e308 and 1e308. Both delays are finite, but the range and the high endpoint's offset both overflow, so its hue is emitted as `hsl(NaN 95% 66%)` instead of the high end of the ramp.
- evidence: read
- severity: low
- fix:
- size: line
- cause: overflowing range normalization
- confidence: sure

## The last stamp draws intermediate values during a discrete switch
- where: apps/playground/src/widgets/FoldStamp/curves.ts:79 (gateCurves)
- scenario: For a sampled voice value near 1, the path connects the held value 0.5 at weight 47/96 to the voice value at weight 48/96 with a sloped line. The image depicts every intervening output across that weight interval, although last has only the two held and admitted values. The switch should be rendered at a single x coordinate.
- evidence: read
- severity: low
- fix:
- size: function
- cause: a discontinuity rendered as a segment between samples
- confidence: sure

## A large valid grid can throw before any SVG is produced
- where: apps/playground/src/widgets/FoldStamp/grid.ts:26 (gridSvg)
- scenario: Call the exported gridSvg with 512 columns, 512 rows and 262,144 finite values, one per cell. Spreading all values into Math.min and Math.max can exceed the engine's argument limit, throwing a RangeError instead of returning a stamp.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unbounded argument spread in extrema reduction
- confidence: likely

## Files read
apps/playground/src/widgets/FoldStamp/FoldStamp.module.css
apps/playground/src/widgets/FoldStamp/FoldStamp.stories.module.css
apps/playground/src/widgets/FoldStamp/FoldStamp.stories.tsx
apps/playground/src/widgets/FoldStamp/FoldStamp.tsx
apps/playground/src/widgets/FoldStamp/curves.ts
apps/playground/src/widgets/FoldStamp/grid.ts
apps/playground/src/widgets/FoldStamp/index.ts
apps/playground/src/widgets/FoldStamp/stamp.ts
<!-- done: 8 findings, files read: 8 -->
