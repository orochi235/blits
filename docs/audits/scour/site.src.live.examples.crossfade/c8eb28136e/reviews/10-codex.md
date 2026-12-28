## A raised card extends its hover target above the fixed hit area
- where: site/src/live/examples/glow.ts:40 (cardAt)
- scenario: Hover a card until its face rises 8 px, then move the mouse just above the wrapper into the protruding face. The face still receives pointer events and cardAt treats it as inside the wrapper, so the card stays raised outside its intended fixed hit area. Approaching that same point while the card is at rest leaves it unraised.
- evidence: read
- severity: low
- fix: site/src/styles/examples.css
- size: line
- cause: transformed card face participates in hit testing
- confidence: sure

## Files read

site/src/live/examples/crossfade.ts
site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/reveal.ts

<!-- done: 1 findings, files read: 4 -->
