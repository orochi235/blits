## The Reference sort buttons lose their selected state in forced colors
- where: site/src/styles/api.css:223 (.api-order button[aria-pressed='true'])
- scenario: Use Reference in Windows High Contrast and switch from By concept to A–Z. The pressed state changes in the DOM, but the only visual differences are author text and background colors, which forced colors remaps to the same button colors on both options. The selected order should remain visible after focus moves off the buttons.
- evidence: read
- severity: medium
- fix: site/src/styles/api.css
- size: line
- cause: selection indicated only by forced colors overrides
- confidence: sure

## The light theme leaves member deprecation notices below readable text contrast
- where: site/src/styles/api.css:166 (.api-deprecation p:first-child::before)
- scenario: Read the old positional cell overload under Mix.plot on Reference in light mode. Its small Deprecated prefix uses #c23d7a on #edeff2, a contrast ratio of about 4.30:1, below 4.5:1 for normal-size text. The reference palette already provides a darker class accent for small text.
- evidence: read
- severity: low
- fix: site/src/styles/api.css
- size: line
- cause: deprecation text still uses the demo accent
- confidence: sure

## The Inks demo loses the swatch colors it is comparing in forced colors
- where: site/src/styles/examples.css:126 (.live .inks .dot)
- scenario: Open the Inks demo in Windows High Contrast. The four divs receive their animated color() and ink() samples as inline background colors. Forced colors overrides those fills, so the viewer sees matching empty outlines instead of the two color interpolation and overlap results being compared.
- evidence: read
- severity: medium
- fix: site/src/styles/examples.css
- size: line
- cause: forced colors replaces the rendered samples
- confidence: sure

## The color-mode picker loses the selected thumbnail in forced colors
- where: site/src/styles/examples.css:199 (.live .picker-strip button[aria-pressed='true'])
- scenario: In Windows High Contrast, choose multiply in the blend-modes gallery and move focus to the scrubber. The selected thumbnail's blue border and the unselected thumbnails' transparent borders are forced to button border colors. The tile selection should remain visible independently of focus.
- evidence: read
- severity: low
- fix: site/src/styles/examples.css
- size: line
- cause: selection indicated only by border color
- confidence: sure

## Status lights stop showing query tints and answer flashes in forced colors
- where: site/src/styles/guide-status-lights.css:20 (.live .status-light)
- scenario: In Windows High Contrast, use Fetch in the React Query status-light guide. The demo writes the query tint into the background and its reply flash into box-shadow. Forced colors replaces the background and suppresses the shadow, so the lesson's status colors and answer flashes cannot be seen even as the state text updates.
- evidence: read
- severity: medium
- fix: site/src/styles/guide-status-lights.css
- size: line
- cause: forced colors replaces the visualization's color and glow
- confidence: sure

## Layer C's small order label falls below normal text contrast
- where: site/src/styles/rig.css:95 (.live .rig-chip-c)
- scenario: Read the initial C A B ordering in the stack-order demo. C is white on #8a5cf0 at 0.8rem, a contrast ratio of about 4.31:1, below the 4.5:1 threshold for text at that size. The label identifies which layer is being swapped.
- evidence: read
- severity: low
- fix: site/src/styles/rig.css
- size: line
- cause: layer C retains the low-contrast default foreground
- confidence: sure

## Rig buttons lose their pressed indication in forced colors
- where: site/src/styles/rig.css:64 (.live .rig-row button[aria-pressed='true'])
- scenario: In Windows High Contrast, toggle Replies fail or Offline on the status-light guide and move focus to Fetch. The pressed and idle styles differ only in border and background colors, which are forced to the same system button colors. The current setting should be visible before another fetch.
- evidence: read
- severity: medium
- fix: site/src/styles/rig.css
- size: line
- cause: pressed indication depends on forced colors overrides
- confidence: sure

## Safari can stop exposing documentation tables as tables at mobile widths
- where: site/src/styles/api.css:292 (.api-rows mobile layout), site/src/styles/site.css:205 (.page > table mobile layout)
- scenario: Use VoiceOver in Safari at a narrow viewport and navigate the Transport member table on Reference or the benchmark table on Engine. The mobile rules replace the native CSS table display with block layout. Safari can remove the affected native table roles from the accessibility tree, so table navigation and row or column context available at wider widths disappear.
- evidence: read
- severity: medium
- fix: site/src/styles/api.css, site/src/styles/site.css, site/src/components/Rows.astro
- size: design
- cause: responsive layout replaces semantic table display
- confidence: likely

## The Reference filter focus ring is clipped by its scrolling container
- where: site/src/styles/api.css:180 (.api-index)
- scenario: At a phone width, press / on Reference with a hardware keyboard. The filter fills the unpadded scrollport and sits flush against its top and sides. The site's 2px focus outline with a 2px outward offset is painted outside those edges and clipped, leaving only the bottom of the indicator.
- evidence: read
- severity: low
- fix: site/src/styles/api.css
- size: line
- cause: outward focus outline at the edge of an overflow container
- confidence: sure

## Wrapped demo controls cover the first result row at narrow widths
- where: site/src/styles/site.css:252 (--stage-control-room, .stage-control)
- scenario: At 320 CSS px, play the Status lights guide demo and switch focus away. Live.tsx shows Pause, Run again, and the Paused — focus to resume hint. The hint wraps below the buttons inside the absolute controls, but the stage reserves only one fixed-height strip. The wrapped hint crosses into the first status row instead of having its own space.
- evidence: read
- severity: medium
- fix: site/src/styles/site.css, site/src/styles/live.css
- size: design
- cause: fixed clearance for an absolutely positioned wrapping control group
- confidence: likely

## Files read

site/src/styles/api.css
site/src/styles/examples.css
site/src/styles/guide-status-lights.css
site/src/styles/rig.css
site/src/styles/site.css

<!-- done: 10 findings, files read: 5 -->
