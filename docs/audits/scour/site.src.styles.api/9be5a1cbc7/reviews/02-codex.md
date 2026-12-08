## Light-theme API type and literal text has insufficient contrast
- where: site/src/styles/api.css:82 (.tk-type, .tk-ref, .tk-lit)
- scenario: Open the API reference in light mode and read a signature containing a green type or amber literal. Both foregrounds fall below 4.5:1 against the signature background #e3e6ea, making ordinary-sized code harder to read.
- evidence: read
- severity: medium
- fix: site/src/styles/site.css
- size: line
- cause: voice colors reused as small text colors
- confidence: sure

## Light-theme API kind letters have insufficient contrast
- where: site/src/styles/api.css:38 (.api-badge)
- scenario: Read the small v and i badges in the light-mode export index. The #edeff2 letters on amber #b97f06 and green #2c8a57 fall below 4.5:1, reducing legibility of the export-kind indicator.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: one foreground shared across differently colored badge backgrounds
- confidence: sure

## The inks comparison clips the left-hand channel labels on narrow phones
- where: site/src/styles/examples.css:102 (.live .inks)
- scenario: Open the inks example at 320 CSS pixels. The page leaves 288px for the stage, and the grid uses 272px for padding, gaps, and the two swatch columns before allowing for the color() and ink() labels. Centering the wider tracks puts the labels against or beyond the stage edge, where overflow is hidden. The channel names should remain visible beside the comparison.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: fixed swatch tracks and gaps in a centered grid
- confidence: sure

## The retheme demo clips its live lightness readout on phones
- where: site/src/styles/rig.css:94 (.live .rig-read)
- scenario: Open Retheme at 320 CSS pixels. The Publish readout includes the hex value, current lightness, and as-designed lightness on a line over 350px wide at the declared monospace size. The preformatted line cannot wrap and the stage hides overflow, so the end of the line disappears.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: preformatted readouts cannot wrap inside clipped stages
- confidence: sure

## API order buttons lose their visible keyboard focus indicator
- where: site/src/styles/api.css:176 (.api-order)
- scenario: Tab from the export filter to By concept and then to A–Z. Both buttons fill the height of the overflow-hidden group, and the site's focus outline is offset 2px outside the focused button. The group clips the top and bottom of the outline and its outside edge, leaving only a stroke over the neighboring button instead of a visible outline around the focused control.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: offset focus outline inside an overflow-hidden group
- confidence: sure

## Enlarging text can clip the status lights' Fetch buttons
- where: site/src/styles/guide-status-lights.css:8 (.live .status-row)
- scenario: Set the browser's default font size to 22px and open Status lights at 320 CSS pixels. The page and rig padding leave about 232px for each row. The first two columns and three gaps already consume 187px, and the remaining columns must fit an unbreakable status word and a padded Fetch button. The row grows past the available width and the stage clips the Fetch control. The control should remain fully visible when text is enlarged.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: status grid never reflows its four columns
- confidence: sure

## Stack order chip letters are hard to distinguish
- where: site/src/styles/rig.css:74 (.live .rig-chip)
- scenario: Read the order labels in Stack order. The 0.8rem white A and B letters sit on #f08a24 and #2fb8a0 respectively, both below 3:1 contrast. The letters identify the layers independently of their colors and should be legible.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: white text over bright chip fills
- confidence: sure

## The focused skip link can sit behind the desktop navigation
- where: site/src/styles/site.css:76 (.skip:focus)
- scenario: On a desktop page, press Tab from the start of the document. The skip link moves into the top-left corner over the rail, but the later sticky rail establishes a stacking context above the link, and its logo can paint over the focused affordance. The link should appear above the rail when focused.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: focused absolute link lacks stacking priority
- confidence: likely

## Files read

site/src/styles/api.css
site/src/styles/examples.css
site/src/styles/guide-status-lights.css
site/src/styles/rig.css
site/src/styles/site.css

<!-- done: 8 findings, files read: 5 -->
