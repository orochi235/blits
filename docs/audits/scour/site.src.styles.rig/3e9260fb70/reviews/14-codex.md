## The live stage's focus hint can cover the demo canvas
- where: site/src/styles/live.css:55 (`.stage-controls`)
- scenario: Open a canvas demo such as Burst in a 320 CSS-pixel-wide window and move focus to the browser chrome. Live shows Pause, Run again, and the focus hint in one absolutely positioned row. The two buttons take at least 11rem combined, and the hint wraps in the space left over. Its three lines extend below the 2.6rem reserved strip onto the canvas. The controls and hint should fit above the drawing.
- evidence: read
- severity: low
- fix: site/src/components/Live.tsx
- size: function
- cause: fixed stage clearance for a wrapping overlay
- confidence: likely

## The scrubbing guide clips the last hop targets with large default text
- where: site/src/styles/guide-scrubbing.css:16 (`.live .scrub-column`)
- scenario: Open the Scrubbing guide at 320 CSS pixels with a 32px browser default font size. Its seven nonshrinking 1.5rem columns need 336px before gaps, while the live stage is 256px wide before the demo's own padding. The stage clips the end of the row, including hop buttons and projected ghosts. Every dot should stay visible and operable.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fixed nonshrinking dot columns
- confidence: sure

## The explainer transport can extend past the viewport with large default text
- where: site/src/styles/explainer.css:23 (`.explainer-transport`)
- scenario: Open an explainer at 320 CSS pixels with a 32px browser default font size and choose Boomerang. Even with the tracks label wrapped, the tracks button, the unbreakable Boomerang word and its button padding, the 7ch time output, and both gaps cannot fit on the single flex line. The row extends past the viewport and the elapsed time requires horizontal scrolling. The controls and time should be readable within the page width.
- evidence: read
- severity: low
- fix:
- size: line
- cause: transport forced onto one flex line
- confidence: sure

## The React guide clips its frame and commit counters with large default text
- where: site/src/styles/guide-react.css:32 (`.live .react-counts`)
- scenario: Open From React at 320 CSS pixels with a 32px browser default font size. The stage is 256px wide, leaving 192px after the counter row's padding. The two readouts reserve 11ch between them and each anonymous label needs space for its longest word. The centered, nonwrapping flex line extends past the clipped stage, hiding portions of the labels and readouts used to compare React commits with animation frames.
- evidence: read
- severity: low
- fix:
- size: line
- cause: counter labels and readouts forced onto one line
- confidence: sure

## Status lights can clip the Fetch controls with large default text
- where: site/src/styles/guide-status-lights.css:10 (`.live .status-row`)
- scenario: Open Status Lights at 320 CSS pixels with a 32px browser default font size while the initial queries display `pending, fetching`. The rig leaves a 192px-wide grid. The lamp, the longest unbreakable state word, the Fetch button and three gaps already need more than that width, even if the query-name track shrinks to zero. The state and Fetch action should stay readable and operable within the stage.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rigid four-column grid with intrinsic minimums
- confidence: sure

## The retheme preview cuts off its action samples with large default text
- where: site/src/styles/rig.css:158 (`.live .mock-row`)
- scenario: Open the retheme demo at 320 CSS pixels with a 32px browser default font size. The preview is at most 192px wide inside the rig, and its body's padding takes another 1.8rem. The two padded, single-word Publish and Preview samples cannot shrink to fit that row. The mock's overflow clipping hides Preview, so the reader cannot see the selected theme applied to both samples.
- evidence: read
- severity: low
- fix:
- size: line
- cause: mock action row cannot wrap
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

<!-- done: 6 findings, files read: 10 -->
