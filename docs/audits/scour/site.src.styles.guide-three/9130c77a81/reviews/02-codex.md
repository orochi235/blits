## The Three.js demo shows a hand cursor over meshes with no click action
- where: site/src/styles/guide-three.css:6 (.live .three-scene.three-over)
- scenario: On the default Three.js guide, hover over a foreground mesh until it glows, then click it → the hand cursor signals a click action, but clicking does nothing. The demo only reacts to hover there, so the cursor should indicate hover or retain its default.
- evidence: read
- severity: low
- fix: site/src/styles/guide-three.css
- size: line
- cause: click cursor on a hover-only target
- confidence: sure

## Files read
site/src/styles/guide-frame-loop.css
site/src/styles/guide-three.css
<!-- done: 1 findings, files read: 2 -->
