## Stopping the inks demo leaves its swatch grid mounted
- where: site/src/live/examples/inks.ts:37 (demo setup)
- scenario: Call the demo's returned stop function while retaining its root → the animation and mix stop, but the old grid stays visible. Mounting into that root again adds a second grid. Stopping should remove the grid owned by the demo.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing grid teardown
- confidence: sure

## Stopping the retheme demo leaves its mock and controls mounted
- where: site/src/live/examples/retheme.ts:112 (demo setup)
- scenario: Call the demo's returned stop function while retaining its root → its mock and controls remain visible with the listeners removed. Mounting again adds a new interactive mock beside the stale one. Stopping should remove the wrapper owned by the demo.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing wrapper teardown
- confidence: sure

## Quickly re-enabling Disabled leaves the mute effect stalled
- where: site/src/live/examples/retheme.ts:174 (Disabled click handler)
- scenario: Turn Disabled on and let it settle. Turn it off, then turn it on again about 100 ms later → the button becomes pressed immediately, but the mute coverage stays near 80% for about 400 ms before increasing again. The reversal should start restoring mute coverage from its current level as soon as the button is pressed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the old mute keeps fading out at the same rate as its replacement fades in
- confidence: sure

## Files read

site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/retheme.ts
site/src/live/examples/reveal.ts

<!-- done: 3 findings, files read: 4 -->
