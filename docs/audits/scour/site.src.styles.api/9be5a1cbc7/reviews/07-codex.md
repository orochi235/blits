## The selected picker thumbnail suppresses its keyboard focus indicator in forced colors
- where: site/src/styles/examples.css:232 (forced-colors picker selection)
- scenario: In Windows High Contrast, tab to the selected thumbnail in Blend modes or Number rules, then tab away. The selected button uses the same 1px Highlight outline in both states because the selection rule outranks the global :focus-visible outline. A keyboard user should be able to distinguish focus from selection.
- evidence: read
- severity: medium
- size: line
- cause: selected state overrides focus outline
- confidence: sure

## The export index can hide a keyboard-focused link behind its sticky controls
- where: site/src/styles/api.css:200 (.api-index-controls)
- scenario: In Reference, scroll the export index deep enough for the filter and sort controls to stick. Shift+Tab from the first fully visible export to a preceding export whose row lies under the sticky controls. The row is inside the scrollport, so focus can land on it without scrolling, and the controls paint over it. The focused export should be brought below the controls.
- evidence: read
- severity: medium
- size: function
- cause: sticky header occludes focus without a focus reveal rule
- confidence: likely

## API fragment links lose their destination highlight in forced colors
- where: site/src/styles/api.css:339 (API fragment target rules)
- scenario: Follow an API member link in Windows High Contrast. The browser scrolls to the row, but forced colors replaces the target's tinted background with the ordinary canvas background. Amid adjacent rows the destination has no visual marker. The exact target should remain marked with a system-color border or outline.
- evidence: read
- severity: low
- size: line
- cause: target indication relies on a forced background color
- confidence: sure

## The frame-loop rate slider changes rows when its clocks disagree
- where: site/src/styles/guide-frame-loop.css:3 (.grid-rate)
- scenario: On a roughly 360px viewport, pause just one of the frame-loop grid demo's two clocks through the debug panel. The readout changes from one value such as `1.00×` to `0.00× 1.00×`. The 5ch minimum only reserves one value, so the wrapping flex row no longer fits the label, range and readout together. Restoring equal rates shifts the controls again. The layout should accommodate both readout states without reflowing the controls.
- evidence: read
- severity: low
- size: line
- cause: width budget covers only one clock
- confidence: likely

## Hiding a single-track timeline shrinks its pointer target to 13 pixels
- where: site/src/styles/timeline.css:99 (collapsed timeline tracks)
- scenario: On a phone, choose Hide tracks in the Seconds explainer and try to scrub. The timeline still acts as the time slider, but its only track is 5px high, and padding and borders bring the whole hit area to just 13px. A touch slightly above or below the strip misses the slider. The collapsed timeline should preserve a usable hit area while rendering the compact strip.
- evidence: read
- severity: low
- size: line
- cause: collapsed artwork sets the slider hit area
- confidence: sure

## Files read

site/src/styles/api.css
site/src/styles/examples.css
site/src/styles/guide-frame-loop.css
site/src/styles/site.css
site/src/styles/timeline.css

<!-- done: 5 findings, files read: 5 -->
