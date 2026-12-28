## Repeated Hop clicks can send the selected lamp out of the debugging stage
- where: site/src/styles/guide-debugging.css:18 (.live .debug-lamp)
- scenario: Select a lamp and click Hop several times quickly. Each click schedules a separate hop on the same lamp, and the guide sums their displacements. Three nearly simultaneous hops lift it about 84px, exceeding the roughly 72px from the stage top to the resting lamp. The stage clips the lamp and can leave its selection button temporarily unreachable by pointer. The lamp should stay in the visible demonstration area as the hops combine.
- evidence: read
- severity: low
- size: line
- cause: unbounded summed translation in a clipped stage
- confidence: sure

## Keyboard focus hides the debugging lamp's pulse in forced colors
- where: site/src/styles/guide-debugging.css:47 (.live .debug-lamp:focus-visible)
- scenario: In a Windows contrast theme, Tab to lamp A or C while idle is running. The forced-colors renderer shows the pulse by varying outline width, but the focus rule replaces that outline with a fixed 2px outline. The lamp's pulse disappears for as long as it has keyboard focus.
- evidence: read
- severity: low
- size: line
- cause: focus and pulse use the same outline
- confidence: sure

## Rapid hops can clip the scrubbing demo's current and projected dots
- where: site/src/styles/guide-scrubbing.css:16 (.live .scrub-column)
- scenario: Activate one dot several times in quick succession with Enter or Space. Each activation adds a hop to the sum, so three roughly overlapping hops can send both the dot and, earlier, its projected ghost beyond the top of the clipped Live stage. The preview should keep both positions visible, and the focused dot should stay visible while it can still be activated.
- evidence: read
- severity: low
- fix: site/src/styles/guide-scrubbing.css, site/src/live/guides/scrubbing.ts
- size: function
- cause: unrestricted additive displacement in a fixed-height stage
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

<!-- done: 3 findings, files read: 10 -->
