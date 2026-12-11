## Unlit debugging lamps lose their keyboard focus indicator in forced colors
- where: site/src/styles/guide-debugging.css:41 (forced-colors .live .debug-lamp)
- scenario: With Windows contrast mode on, Tab from the playback control to an unlit debugging lamp. The lamp's glow sets its outline width to zero, overriding the site's focus outline. There should be a visible keyboard focus indicator even when a lamp is off.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: Glow and keyboard focus share the outline.
- confidence: sure

## The playback overlay intercepts clicks on the physics demo’s Tidy button
- where: site/src/styles/live.css:54 (.stage-controls)
- scenario: Open the Physics guide and click the center of Tidy after the demo loads. The playback overlay spans the stage at the same vertical position and has z-index 1, so its empty area to the right of Run again sits over Tidy and catches the click. The exposed Tidy button should receive clicks across its face.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: The full-width overlay receives pointer events in its empty area.
- confidence: sure

## Narrow demos truncate the instruction for resuming playback
- where: site/src/styles/live.css:79 (.stage-hint)
- scenario: At a 320 CSS pixel viewport, switch focus to another window while a live demo is playing. Pause and Run again each reserve at least 5.5rem, so the remaining space for “Paused — focus to resume” is too short. The ellipsis hides how to resume, which should remain visible at that width.
- evidence: read
- severity: low
- fix:
- size: design
- cause: The status shares a single nonwrapping row with two inflexible buttons.
- confidence: sure

## The color and ink demo loses all four swatch colors in forced colors
- where: site/src/styles/live.css:88 (forced-colors .live .dot)
- scenario: With Windows contrast mode on, run the color() and ink() comparison on the Channels page. The swatches draw their results only through inline backgrounds, which forced colors replaces with the same system background. Four outlined circles remain, so the reader cannot see the grayed versus vivid purple that the example demonstrates.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: The forced-colors rule keeps the swatch outlines but leaves the data-bearing fills subject to palette substitution.
- confidence: sure

## Pressed rig buttons lose their distinct keyboard focus indicator in forced colors
- where: site/src/styles/rig.css:187 (forced-colors pressed rig-row button)
- scenario: With Windows contrast mode on, Tab to the selected brand in the Retheme example or to an enabled fault toggle in the Patch library guide. The pressed-state outline overrides the site's focus outline, so the control looks the same before and after receiving focus. Both selection and keyboard focus should remain visible.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: Pressed state and keyboard focus share the outline.
- confidence: sure

## Playback glyphs can blend into the button face in forced colors
- where: site/src/styles/glyph.css:20 (forced-colors [data-glyph]::before)
- scenario: Open a live demo with a light Windows contrast theme. The button uses the system ButtonText and ButtonFace colors, while its pseudo-element opts out and resolves currentColor from the inherited authored light --paper text color. The play triangle or pause bars have little contrast on the light button face and should use the same system foreground as the label.
- evidence: read
- severity: low
- fix:
- size: line
- cause: The glyph opts out of forced colors without assigning a system foreground.
- confidence: likely

## Files read

site/src/styles/glyph.css
site/src/styles/guide-debugging.css
site/src/styles/guide-in-order.css
site/src/styles/guide-patch-library.css
site/src/styles/guide-react.css
site/src/styles/guide-scrubbing.css
site/src/styles/guide-three.css
site/src/styles/live.css
site/src/styles/rig.css
site/src/styles/timeline.css

<!-- done: 6 findings, files read: 10 -->
