## Disabled hop dots still look clickable while the panel holds the mix
- where: site/src/styles/guide-scrubbing.css:29 (.live .scrub-dot)
- scenario: Hold the Scrubbing demo in the debug panel. Its paint function disables all seven hop buttons, but the dots retain the same fill and pointer cursor. The buttons contain no rendered text for the browser's disabled text color to affect. A sighted user still sees active-looking hop controls even though clicking them cannot cue a hop.
- evidence: read
- severity: low
- size: line
- cause: enabled styling also applies to disabled buttons
- confidence: sure

## The focus-pause hint can overlap the drawing area
- where: site/src/styles/live.css:55 (.stage-controls)
- scenario: Start a live demo in a narrow window or zoomed page and move focus to another window. Live adds “Paused — focus to resume” beside Pause and Run again. The two buttons cannot shrink or wrap, so the hint wraps into a tall column. The entire row is absolutely positioned and the stage reserves a fixed strip, so the hint extends into the demo drawing area instead of reserving space for its wrapped height.
- evidence: read
- severity: low
- fix: site/src/components/Live.tsx, site/src/styles/rig.css
- size: design
- cause: fixed stage clearance for a variable-height overlay
- confidence: sure

## Files read

site/src/styles/explainer.css
site/src/styles/glyph.css
site/src/styles/guide-debugging.css
site/src/styles/guide-in-order.css
site/src/styles/guide-patch-library.css
site/src/styles/guide-react.css
site/src/styles/guide-scrubbing.css
site/src/styles/guide-status-lights.css
site/src/styles/live.css
site/src/styles/rig.css

<!-- done: 2 findings, files read: 10 -->
