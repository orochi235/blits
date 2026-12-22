## Pointing at the top of a raised card makes it settle
- where: site/src/live/examples/glow.ts:73 (paint)
- scenario: Hover the middle of a card until it rises 8 px, then move the mouse into the top few pixels of its visible face. The face has `pointer-events: none` and its fixed wrapper starts below that strip, so the demo registers a pointer exit and lowers the card while the pointer is still over the visible face. The fixed hit area should cover the raised face as well as the resting face.
- evidence: read
- severity: low
- fix: site/src/styles/examples.css
- size: line
- cause: fixed hit area excludes part of the translated face
- confidence: sure

## Files read

site/src/live/examples/crossfade.ts
site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/reveal.ts

<!-- done: 1 findings, files read: 4 -->
