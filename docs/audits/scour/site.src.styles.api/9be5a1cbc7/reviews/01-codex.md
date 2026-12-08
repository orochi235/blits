## The reference sort buttons clip their keyboard focus indicators
- where: site/src/styles/api.css:181 (.api-order)
- scenario: Tab from the reference search field to By concept or A–Z. The global focus outline sits outside each button, while the buttons fill an overflow-hidden group. The group clips the outline along the outside edges, leaving only a fragment near the divider instead of a visible outline around the focused control.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: outward focus outline inside a clipping container
- confidence: sure

## The inks example clips its left column on narrow phones
- where: site/src/styles/examples.css:104 (.live .inks)
- scenario: Open the color and ink comparison at 320 CSS pixels. The 288px stage must fit two 96px swatch columns, 48px of gaps, 32px of padding and the color() label. The centered grid overflows and the stage hides part of the first column instead of fitting all three columns.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: fixed swatch columns and gaps exceed the available width
- confidence: sure

## The status-lights demo cuts off its Fetch controls on narrow screens
- where: site/src/styles/guide-status-lights.css:10 (.live .status-row)
- scenario: Open the guide in a 280 CSS pixel viewport, such as a zoomed browser pane, while a query is fetching. The rig content is 216px wide. The fixed tracks and gaps take 136px before the grid fits the unbroken “fetching” token and Fetch button. The last track extends into the stage's clipped area. The row should reflow so both the state and button remain visible.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: grid track minimums cannot fit the narrow stage
- confidence: likely

## Unwrapped rig readouts lose their values on narrow screens
- where: site/src/styles/rig.css:98 (.live .rig-read)
- scenario: Open the retheme example on a 320px phone and change the theme. Its monospace Publish readout puts the current and designed lightness on one line wider than the demo. The stage clips the text instead of allowing it to wrap and keeping both values readable. The in-order budget readout uses the same rule.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: preserved whitespace forbids line wrapping
- confidence: sure

## The focused skip link can sit behind the rail logo
- where: site/src/styles/site.css:76 (.skip:focus)
- scenario: Press Tab on a fresh light-mode page. The focused skip link moves to the top left, in the area occupied by the rail logo. The later sticky rail and its positioned logo paint above the link, so the logo can cover its label and focus indicator. The focused link should be the topmost control in that area.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: skip link has no stacking priority over the rail
- confidence: sure

## Light-mode reference badges have low-contrast kind letters
- where: site/src/styles/api.css:47 (.api-badge)
- scenario: Read the light-mode export index. The tiny const and interface letters use the paper color against gold and green fills. Those combinations are around 3:1, below 4.5:1 for small text, making the only visible kind labels hard to distinguish. The same badge treatment carries over to the entry headings.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: one glyph color is reused across differently lit fills
- confidence: sure

## Light-mode signature highlighting makes type names and literals hard to read
- where: site/src/styles/api.css:82 (.tk-type, .tk-ref, .tk-lit)
- scenario: Read a reference signature in light mode. Type names and links use green and literals use gold over the light gray code background. Their contrast is roughly 3:1 or lower even though the text is small, making parts of a signature harder to read than the surrounding code. The foreground colors should preserve readable contrast against the code panel.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: voice colors used directly as small text on a light panel
- confidence: sure

## Stack-order chips make their A and B identifiers hard to read
- where: site/src/styles/rig.css:81 (.live .rig-chip)
- scenario: Read the labeled order chips in the Stack order demo. The white 0.8rem A and B glyphs sit on orange and teal backgrounds with roughly 2.5:1 contrast. Those glyphs identify the layers and should remain readable without relying on the fill colors.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: white glyphs on light chip fills
- confidence: sure

## Files read

site/src/styles/api.css
site/src/styles/examples.css
site/src/styles/guide-status-lights.css
site/src/styles/rig.css
site/src/styles/site.css

<!-- done: 8 findings, files read: 5 -->
