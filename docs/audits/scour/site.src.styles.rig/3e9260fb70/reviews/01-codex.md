## The live demo's blur status can overlap the demo
- where: site/src/styles/live.css:53 (.stage-controls)
- scenario: A running demo on a narrow window loses focus, so Live adds “Paused — focus to resume” beside Pause and Run again. The flex group wraps the status to a second line, but absolute positioning keeps it out of layout and the stage still reserves only 2.6rem. The status overlays stage content, including the top of canvases that start immediately after the reserved strip. The strip should accommodate the wrapped controls.
- evidence: read
- severity: medium
- fix: site/src/components/Live.tsx, site/src/styles/rig.css
- size: design
- cause: wrapping overlay with a fixed-height reservation
- confidence: sure

## Forced colors erase the rig buttons' selected state
- where: site/src/styles/rig.css:64 (.rig-row button[aria-pressed='true'])
- scenario: In Windows forced colors, toggle “Write tint, undeclared” in the patch-library demo or pick a brand in Retheme. The browser maps the pressed and unpressed backgrounds and borders to the same system colors, so sighted users cannot identify which toggles are active. A visible state marker should survive the forced palette.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: pressed styling depends entirely on author colors
- confidence: sure

## Forced colors hide the Retheme demo's color changes
- where: site/src/styles/rig.css:123 (.mock descendants)
- scenario: Open Retheme in a forced-colors browser and switch brand or leave Cycle running. The Publish hex readout changes, but the mock's foregrounds, fills and borders are replaced with system colors, so the mock cannot demonstrate the changing palette. The palette specimen should preserve the colors it is demonstrating.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: color specimen inherits forced palette substitution
- confidence: sure

## The debugging guide's columnar readout wraps instead of scrolling
- where: site/src/styles/guide-debugging.css:26 (.debug-read)
- scenario: On a narrow phone, the lamps demo emits the padded id, voice, tags, state and weightOf columns into the readout. The inherited pre-wrap and overflow-wrap declarations break the header and rows at different positions, leaving text and values on unrelated lines. The intended horizontal scroll never exposes a complete aligned row.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: inherited wrapping defeats horizontal overflow
- confidence: sure

## The debugging lamps lose their pulse in forced colors
- where: site/src/styles/guide-debugging.css:17 (.debug-lamp)
- scenario: Open the debugging guide with forced colors enabled and let the idle voices run. Lamps A and C rise and fall, but their glow custom property only changes a background that the browser replaces with ButtonFace. The pulse voice should still produce a distinguishable visual change.
- evidence: read
- severity: low
- fix:
- size: line
- cause: glow depends on a forced button background
- confidence: sure

## The effects-in-order underline disappears in forced colors
- where: site/src/styles/guide-in-order.css:26 (.in-order-rule)
- scenario: Watch the report type in with forced colors enabled. The underline grows geometrically, but its background and the report card background are both forced to Canvas. This removes the visible underline step from the sequence.
- evidence: read
- severity: low
- fix:
- size: line
- cause: decorative span and card receive the same forced background
- confidence: sure

## The React guide's card buttons ignore mouse and touch
- where: site/src/styles/guide-react.css:13 (.react-demo .card)
- scenario: Click or tap the Channel card, or hover it with a mouse. The button itself owns the lift and hover handlers in react-stage.tsx, but inherits the shared .live .card rule's pointer-events: none. A pointer cursor alone leaves the button out of hit testing, so these interactions never reach the handlers. Keyboard activation still reaches the button.
- evidence: read
- severity: high
- fix:
- size: line
- cause: interactive buttons reuse a pointer-transparent class
- confidence: sure

## The playback glyph can disappear against a forced-color button
- where: site/src/styles/glyph.css:22 ([data-glyph]::before)
- scenario: With a light forced-colors palette, the stage button uses its system ButtonFace and ButtonText colors. The opted-out pseudo-element can still paint its triangle or bars using the inherited author color from the button, which is the light paper color in light mode. Against a white ButtonFace the glyph becomes effectively invisible while the label remains legible. The glyph should use the same visible foreground as the button text.
- evidence: read
- severity: low
- fix:
- size: line
- cause: opting the glyph out also bypasses forced foreground inheritance
- confidence: likely

## The crossfade example clips the end dots when they pulse on a narrow phone
- where: site/src/styles/live.css:25 (.live .dots)
- scenario: At a 320px viewport with default text sizing, the page leaves 288px for the live stage. Seven 24px dots and six 20px gaps already use all 288px, so switching to Pulse makes the end dots scale beyond the stage, whose overflow clips them. The row should leave room for the 1.5× pulse at the edges.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fixed gaps leave no allowance for transforms inside a clipped stage
- confidence: sure

## Forced colors remove the color part of the crossfade
- where: site/src/styles/live.css:78 (forced-colors .live .dot)
- scenario: In the Crossfade example with forced colors enabled, switch from Wave to Pulse. The seven dot divs continue moving and scaling, but the author backgrounds assigned from the mixed pose are forced to Canvas. The added border keeps the dots locatable while the changing color that the example demonstrates is lost.
- evidence: read
- severity: low
- fix: site/src/live/examples/crossfade.ts
- size: line
- cause: forced-colors fallback preserves outlines only
- confidence: sure

## Rig comparison canvases are clipped below the grid's fixed column minimum
- where: site/src/styles/rig.css:34 (.rig-pair)
- scenario: Zoom the Stack order or White balance example until the demo's content width is below 11rem, for example a 200px CSS viewport with the default 1rem page and rig padding on each side. The single remaining comparison column is still at least 11rem wide inside the 136px content area, so .live-stage clips the right side of the canvas. The final column should shrink to the available width.
- evidence: read
- severity: low
- fix:
- size: line
- cause: hard minimum grid width exceeds narrow container
- confidence: sure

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
<!-- done: 11 findings, files read: 10 -->
