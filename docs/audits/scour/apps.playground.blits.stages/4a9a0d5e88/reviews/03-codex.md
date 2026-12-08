## A dot's turn tick erases previously drawn subjects
- where: apps/playground/src/blits/stages/draw.ts:121 (dot)
- scenario: Animate two dots into an overlap using the offset channel → the later dot's tick punches through both dots and their glows to the canvas background. The tick should cut only the later dot's fill, leaving underlying content visible.
- evidence: read
- severity: medium
- size: function
- cause: destination-out applied to the shared canvas
- confidence: sure

## Dot pointer coordinates stop tracking the rendered grid in a narrow stage
- where: apps/playground/src/blits/stages/draw.ts:69 (dotsAt)
- scenario: A two-column canvas measures 70 CSS px wide → the renderer places column 1 at x=30, but pointing there reports column 0 to around effects. At this width the grid spacing is negative and the pointer mapping refuses to invert it.
- evidence: read
- severity: low
- size: function
- cause: fixed padding and inconsistent handling of negative grid spacing
- confidence: sure

## An opaque black color pose renders in the theme accent
- where: apps/playground/src/blits/stages/draw.ts:92 (paint)
- scenario: Author an opaque black color keyframe → toHex returns 0x000000 and cssColor substitutes the theme accent. A written black pose should render black while an unwritten pose should still use the accent.
- evidence: read
- severity: medium
- size: line
- cause: resolved black shares the fallback sentinel
- confidence: sure

## Combining marks are drawn in separate cells from their letters
- where: apps/playground/src/blits/stages/draw.ts:164 (drawLetters)
- scenario: Enter the decomposed spelling of café with e followed by U+0301 → subjectsOf gives the acute accent its own subject and drawLetters paints it at the next cell's center in a separate canvas text call. The accent should stay over the e, as it does for the precomposed spelling.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/stage.ts
- size: function
- cause: subject boundaries split grapheme clusters
- confidence: sure

## A paused stage can retain the wrong backing resolution after a display change
- where: apps/playground/src/blits/stages/Stage.tsx:75 (Stage)
- scenario: Pause playback and move the browser window from a 1× display to a 2× display while the stage keeps the same CSS size and color scheme → neither observer triggers and the draw effect leaves the 1× bitmap stretched on the 2× display until another redraw. The backing resolution should track the new device pixel ratio while paused.
- evidence: read
- severity: low
- size: function
- cause: redraw dependencies omit device pixel ratio changes
- confidence: sure

## Files read

apps/playground/src/blits/stages/Stage.module.css
apps/playground/src/blits/stages/Stage.tsx
apps/playground/src/blits/stages/draw.ts

<!-- done: 5 findings, files read: 3 -->
