## The mobile export index clips the keyboard focus outline around the filter
- where: site/src/styles/api.css:283 (mobile .api-index)
- scenario: At a 390px viewport, press / on the Reference page to focus the export filter. The index is a scroll container with no padding and the filter fills its width at the very top, so the outward focus outline is clipped on the top and both sides. The keyboard focus indicator should remain visible around the input.
- evidence: read
- severity: low
- size: line
- cause: zero padding around a full-width control inside a scroll container
- confidence: sure

## API deprecation labels have insufficient text contrast in light mode
- where: site/src/styles/api.css:166 (.api-deprecation p:first-child::before)
- scenario: Read the deprecated plot overload or the renamed roles option in the light theme. The small Deprecated label uses #c23d7a on #edeff2 (roughly 4.3:1), below 4.5:1 for normal text, although the stylesheet already defines a darker API accent.
- evidence: read
- severity: low
- size: line
- cause: deprecation text uses the demo accent
- confidence: sure

## The stack-order demo's C label has insufficient contrast
- where: site/src/styles/rig.css:95 (.live .rig-chip-c)
- scenario: Open the stack-order demo and read the C chip in the right-hand cue order. The 12.8px white letter on #8a5cf0 has less than 4.5:1 contrast in either theme, making one of the three reorderable chips harder to identify.
- evidence: read
- severity: low
- size: line
- cause: white text on a mid-lightness fill
- confidence: sure

## Burst particles have less than 3:1 contrast even at full opacity in light mode
- where: site/src/styles/examples.css:63 (.live-stage:has(.burst))
- scenario: Run the Burst example in the light theme. The 4px canvas particles read their fill from the stage's computed color, so even fully opaque particles use #b97f06 on the #e3e6ea stage (about 2.75:1), below 3:1 for the meaningful graphic. The fade further reduces the contrast.
- evidence: read
- severity: low
- size: line
- cause: burst accent lacks contrast against the stage surface
- confidence: sure

## The Status Lights demo loses its animated lights in forced-colors mode
- where: site/src/styles/guide-status-lights.css:16 (.live .status-light)
- scenario: Enable a Windows contrast theme, then fetch a query in the Status Lights guide. Forced colors replaces the lamp's background with the same system canvas color as the stage and suppresses its box shadow. The status text changes, but the lamp and its reply flash disappear even though the demo continues writing tint, gain, and flash.
- evidence: read
- severity: medium
- size: line
- cause: lamp rendering relies entirely on forced background and shadow properties
- confidence: sure

## The Physics load error overlaps the demo controls on a narrow screen
- where: site/src/styles/examples.css:52 (.live .physics-tidy)
- scenario: At a 320px viewport, start the Physics guide demo and let Rapier initialization reject. The disabled Tidy button becomes “Physics could not load” and stays absolutely positioned at the top right. The Play/Pause and Run again group occupies the same strip from the left and overlays part of that message. The entire error should stay readable.
- evidence: read
- severity: low
- fix: site/src/styles/examples.css, site/src/live/guides/physics.ts
- size: function
- cause: unreserved space for an expanded error label in the control strip
- confidence: likely

## Files read

site/src/styles/api.css
site/src/styles/examples.css
site/src/styles/guide-status-lights.css
site/src/styles/rig.css
site/src/styles/site.css

<!-- done: 6 findings, files read: 5 -->
