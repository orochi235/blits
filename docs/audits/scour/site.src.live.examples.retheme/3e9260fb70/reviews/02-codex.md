## Stopping Inks leaves its swatch grid in the mount
- where: site/src/live/examples/inks.ts:37 (demo setup)
- scenario: Mount Inks, call the returned stop function, then mount it on the same root → the old static swatch grid remains beside the new animated grid. Stop should remove the grid created by that mount.
- evidence: read
- severity: low
- fix: site/src/live/examples/inks.ts
- size: line
- cause: missing DOM teardown registration
- confidence: sure

## Stopping Retheme leaves a dashboard with dead controls
- where: site/src/live/examples/retheme.ts:112 (demo setup)
- scenario: Mount Retheme, call its stop function, then mount it again on the same root → the original dashboard and buttons remain visible after their listeners and mix are removed. Stop should remove the original dashboard and controls.
- evidence: read
- severity: low
- fix: site/src/live/examples/retheme.ts
- size: line
- cause: missing DOM teardown registration
- confidence: sure

## Inks starts partway through its swatch animation according to page age
- where: site/src/live/examples/inks.ts:61 (demo setup)
- scenario: Start the live example about two seconds after navigation → the first frame is near the midpoint of the four-second loop, with the travel swatch blue and blue fully present in the overlap swatch. The first pass should begin with both swatches red, as their phase-zero keyframes specify. Cueing before the first sync anchors both voices at timestamp zero, so reopening the demo can also start at an unrelated position.
- evidence: read
- severity: low
- fix: site/src/live/examples/inks.ts
- size: line
- cause: looping cues precede the first clock sync
- confidence: sure

## Files read

site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/retheme.ts
site/src/live/examples/reveal.ts

<!-- done: 3 findings, files read: 4 -->
