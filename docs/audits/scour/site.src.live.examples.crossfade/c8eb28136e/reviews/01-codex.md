## Hover glow turns off while the pointer is still over the raised card
- where: site/src/live/examples/glow.ts:38 (cardAt)
- scenario: Hover a card until it rises 8 px, then move the mouse upward into the top few pixels of its visible face → those pixels sit outside the stationary hit wrapper and the translated face has pointer events disabled, so the pointer is treated as having left and the card drops. The glow should stay on while the pointer is over the visible face.
- evidence: read
- severity: low
- fix: site/src/styles/examples.css
- size: line
- cause: the fixed hit box excludes the raised face's top edge
- confidence: sure

## Files read
site/src/live/examples/crossfade.ts
site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/reveal.ts
<!-- done: 1 findings, files read: 4 -->
