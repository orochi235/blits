## The export index can cover the link receiving keyboard focus
- where: site/src/styles/api.css:200 (.api-index-controls)
- scenario: Scroll the export index until the preceding link is fully behind the pinned filter and order buttons, then Shift+Tab to it from the first visible link. The browser can leave the focused link within the nav's scrollport but hidden behind the opaque controls. It should scroll into the usable area below the controls. ApiIndex.astro compensates for the sticky controls when marking the current article, but that path does not run for keyboard focus.
- evidence: read
- severity: medium
- fix: site/src/components/ApiIndex.astro
- size: function
- cause: sticky overlay without a focus scroll inset
- confidence: likely

## Forced colors removes the current export's visual indicator
- where: site/src/styles/api.css:274 (.api-index a[aria-current])
- scenario: Open Reference in Windows High Contrast and follow an export link. The script moves aria-current as the reader navigates, but the only visual differences are author border and background colors, which the forced palette replaces. The current link should still stand out, as the selected order button already does in this mode.
- evidence: read
- severity: low
- fix: site/src/styles/api.css
- size: line
- cause: current state depends only on author colors
- confidence: likely

## Long code listings cannot be scrolled with the keyboard in Safari
- where: site/src/styles/site.css:167 (pre)
- scenario: At a 320px viewport, open the frame-loop guide in Safari and use Tab to navigate its ticker listing. The import line exceeds the pane width, and the pre is the horizontal scroll container. Its syntax spans provide no focusable content, and the Copy button is a sibling, so focus skips the pane and the reader cannot arrow-scroll to the end of the line.
- evidence: read
- severity: medium
- fix: site/src/components/CopyCode.astro
- size: function
- cause: horizontal scroll container is outside the tab order
- confidence: likely

## The picker clips its scrubber at large text sizes
- where: site/src/styles/examples.css:205 (.live .picker-controls)
- scenario: At a 320px viewport with 200% text-only zoom, open Number Rules or Blend Modes. The stage's page and picker padding leave 192px inside the controls. The button minimum grows to 160px and the gap to 24px, leaving only 8px for a native range input. The controls cannot wrap and the stage clips overflow, so the scrubber's right end falls outside the visible stage. Both controls should remain fully visible and operable.
- evidence: read
- severity: low
- fix: site/src/styles/examples.css
- size: line
- cause: nonwrapping row with competing control minimum widths
- confidence: likely

## Files read

site/src/styles/api.css
site/src/styles/examples.css
site/src/styles/guide-frame-loop.css
site/src/styles/site.css
site/src/styles/timeline.css
<!-- done: 4 findings, files read: 5 -->
