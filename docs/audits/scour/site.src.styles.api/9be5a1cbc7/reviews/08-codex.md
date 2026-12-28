## Keyboard focus can move to an export hidden behind the sticky index controls
- where: site/src/styles/api.css:200 (.api-index-controls)
- scenario: Scroll the export list until the filter and order controls stick, then Shift+Tab back through links toward the top. A link can receive focus while its box is still within the scrollport but underneath the opaque controls. The browser has no scroll padding reserving this area, so the focused link can stay covered.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: scrollport does not reserve space for the sticky controls
- confidence: likely

## Forced colors erase the current export indicator
- where: site/src/styles/api.css:274 (.api-index a[aria-current])
- scenario: In Windows High Contrast, scroll the reference so the export index marks a new current entry. Its panel fill and accent border are forced to system colors, and the inactive links' transparent borders can be forced to the same visible color. The index loses the visual cue for which export is current.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: current marker relies on colors that the browser overrides
- confidence: likely

## Reference table member names can overflow the viewport after the mobile layout stacks the cells
- where: site/src/styles/api.css:150 (.api-row-name code)
- scenario: Open the OwnerHandle reference at 320 CSS pixels with 200% text-only zoom. The generated label `readonly ownerHandle` is kept on a single line by the row name rule. The mobile table has no local horizontal scroll and the name is wider than the padded page, so it pushes the page sideways instead of staying readable in its stacked row.
- evidence: read
- severity: low
- fix:
- size: line
- cause: desktop no-wrap rule retained in stacked rows
- confidence: likely

## Picker scrubbers are clipped on narrow screens with enlarged text
- where: site/src/styles/examples.css:205 (.live .picker-controls)
- scenario: Open Blend modes or Number rules at a 320 CSS pixel viewport with 200% text-only zoom. The picker controls force the Play/Pause button and range input onto one line. The button alone has a 5rem minimum and a browser such as Firefox also gives the range an intrinsic width. The pair exceeds the available width and the stage clips the overhang, cutting off the end of the scrubber.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: inflexible minimum widths in a nonwrapping control row
- confidence: likely

## The text reveal clips whole words at narrow widths with enlarged text
- where: site/src/styles/examples.css:12 (.live .reveal-word)
- scenario: Open the text reveal on a 320 CSS pixel viewport with 200% text-only zoom. Page and reveal padding leave 192 pixels for a word while the reveal's minimum font size is about 45 pixels. The inline-block for “Concurrent” has no internal break opportunity, so the stage clips letters as the word appears.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unbreakable word groups inside a clipped stage
- confidence: likely

## A panel seek can change the width of the frame-loop rate readout and move the slider
- where: site/src/styles/guide-frame-loop.css:2 (.live .grid-rate)
- scenario: At a width where the Rate label, slider, and a single readout just fit on one line, set a different rate and use the debug panel to seek only one of the demo's two clocks back before the change. The readout expands from a single five-character value to two values, making the wrapping flex row move it to a new line and resize the slider. The 5ch minimum only reserves room for one rate even though the demo explicitly renders both.
- evidence: read
- severity: low
- fix:
- size: line
- cause: minimum width sized for only one displayed rate
- confidence: sure

## Wrapped timeline labels can be drawn on top of the next track
- where: site/src/styles/timeline.css:60 (.timeline-name)
- scenario: In the time explainer, enlarge text and narrow the viewport until “Sweep, one pass sweep” wraps. The absolutely positioned label uses 36px line boxes in a track that is always 36px high. Its second line is drawn into the following Fade in track, where it can be obscured or read as part of that track.
- evidence: read
- severity: low
- fix:
- size: function
- cause: multiline label in a fixed-height track
- confidence: sure

## Prose links rely on an underline with very low contrast
- where: site/src/styles/site.css:56 (a)
- scenario: Read the Built on blits page in the light theme before hovering or tabbing. A prose link such as “Tone.js” inherits the surrounding text color and its only persistent link marker is a #c8cdd5 underline. Against #edeff2 that marker has about 1.39:1 contrast, making links hard to distinguish for low-vision readers.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: decorative divider color used as the only link marker
- confidence: sure

## Files read

site/src/styles/api.css
site/src/styles/examples.css
site/src/styles/guide-frame-loop.css
site/src/styles/site.css
site/src/styles/timeline.css

<!-- done: 8 findings, files read: 5 -->
