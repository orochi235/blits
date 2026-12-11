## Reference tables lose their table structure on phones in Safari with VoiceOver
- where: site/src/styles/api.css:291 (mobile .api-rows)
- scenario: A VoiceOver reader opens the Mix reference on an iPhone and tries to navigate the members table by row or cell. The table, body and rows switch to block boxes and the cells to inline or block boxes, so WebKit can expose the contents as ordinary text instead of a table with rows and cells.
- evidence: read
- severity: medium
- fix: site/src/components/Rows.astro if retaining the stacked layout with explicit table roles
- size: design
- cause: responsive rules replace native table display roles
- confidence: likely

## Deprecated member guidance has insufficient contrast in the light theme
- where: site/src/styles/api.css:166 (.api-deprecation p:first-child::before)
- scenario: In the light theme, the Deprecated label on the old Mix.plot overload is rendered in #c23d7a against #edeff2. The small text has a contrast ratio of 4.30:1, below 4.5:1. The stylesheet already defines a darker light-theme API accent for small text.
- evidence: read
- severity: low
- fix: site/src/styles/api.css
- size: line
- cause: small semantic label uses a demo accent
- confidence: sure

## High Contrast mode hides the API ordering buttons' selected state
- where: site/src/styles/api.css:223 (.api-order button[aria-pressed='true'])
- scenario: With Windows High Contrast enabled, select A–Z in the reference. Both order buttons render using the same forced button foreground and background, with no border or text treatment to identify which one is pressed.
- evidence: read
- severity: medium
- fix: site/src/styles/api.css
- size: line
- cause: selected state relies only on forced foreground and background colors
- confidence: sure

## High Contrast mode erases the selected thumbnail in the blend and number pickers
- where: site/src/styles/examples.css:199 (.live .picker-strip button[aria-pressed='true'])
- scenario: With Windows High Contrast enabled, open Blend modes or Number rules and choose a thumbnail. Its pressed state changes correctly, but the sole visual marker is the color of the border. Forced colors replaces the border colors on both the pressed and unpressed buttons, so the strip no longer identifies the chosen thumbnail.
- evidence: read
- severity: low
- fix: site/src/styles/examples.css
- size: line
- cause: selected thumbnail differs only by border color
- confidence: sure

## High Contrast mode suppresses status lights and their reply flashes
- where: site/src/styles/guide-status-lights.css:16 (.live .status-light)
- scenario: With Windows High Contrast enabled, open Status lights with React Query and click Fetch. The spans have no border or content, their status tint is forced to the stage's background color, and their flash is a box shadow, which forced colors suppresses. The text still updates, but the guide's lights cannot show either the tint change or the reply flash.
- evidence: read
- severity: medium
- fix: site/src/styles/guide-status-lights.css
- size: line
- cause: light and flash rely on a forced background and suppressed shadow
- confidence: sure

## High Contrast mode erases pressed states on rig controls
- where: site/src/styles/rig.css:64 (.live .rig-row button[aria-pressed='true'])
- scenario: With Windows High Contrast enabled, open Status lights with React Query and toggle Offline or Replies fail. The button label remains the same and the pressed rule only updates border and background colors, which are forced to the same button colors as the unpressed state. A sighted reader cannot tell which toggles are on from the controls.
- evidence: read
- severity: medium
- fix: site/src/styles/rig.css
- size: line
- cause: pressed styling relies only on forced colors
- confidence: sure

## The C chip has insufficient text contrast in Order matters
- where: site/src/styles/rig.css:95 (.live .rig-chip-c)
- scenario: In Order matters, the C chip uses white 0.8rem text on #8a5cf0. The resulting 4.31:1 contrast falls below 4.5:1 for the small letter used to identify the third layer.
- evidence: read
- severity: low
- fix: site/src/styles/rig.css
- size: line
- cause: white label on a mid-lightness fill
- confidence: sure

## The fixed demo control strip lets a wrapped pause notice cover the canvas
- where: site/src/styles/site.css:252 (--stage-control-room)
- scenario: Open Blend modes at a 320px CSS viewport, let it run, and take focus away from the page. In the roughly 288px stage, Pause, Run again and the focus-to-resume notice do not fit in one row. The absolute controls wrap, but the stage still reserves only one row, and the second row extends past the picker's 2.5rem top padding onto the canvas.
- evidence: read
- severity: low
- fix: site/src/styles/live.css, site/src/styles/examples.css, site/src/components/Live.tsx
- size: design
- cause: an out-of-flow toolbar can wrap while the stage reserves fixed space
- confidence: likely

## Mobile Safari can lose table navigation on the home page and guides
- where: site/src/styles/site.css:205 (mobile .page > table)
- scenario: A VoiceOver reader opens the home page's glossary table or the Engine guide's CPU/GPU comparison on an iPhone. The responsive rule turns the native table into a block scroll container, which can remove its table semantics in WebKit. The reader then loses the row and column context when moving through the entries.
- evidence: read
- severity: medium
- fix: site/src/layouts/Page.astro or the Markdown table renderer used by its pages
- size: design
- cause: horizontal scrolling is applied by replacing the table's native display
- confidence: likely

## Files read

site/src/styles/api.css
site/src/styles/examples.css
site/src/styles/guide-status-lights.css
site/src/styles/rig.css
site/src/styles/site.css

<!-- done: 9 findings, files read: 5 -->
