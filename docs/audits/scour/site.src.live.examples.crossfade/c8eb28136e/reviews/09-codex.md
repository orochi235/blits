## A raised glow card extends its own hover target into the surrounding gap
- where: site/src/live/examples/glow.ts:40 (cardAt)
- scenario: Hover a card until it rises 8 px, then move the mouse just above its original top edge while still over the raised face. The transformed face remains a hit-testable descendant of the wrapper, so the pointer still counts as over the card. Approaching that same spot from rest leaves the card dark. The fixed wrapper should define the hover area in either state.
- evidence: read
- severity: medium
- fix: site/src/styles/examples.css
- size: line
- cause: transformed face participates in pointer hit testing
- confidence: sure

## Clicking the empty glow stage fails to pause or resume it
- where: site/src/live/examples/glow.ts:57 (demo setup)
- scenario: Click the blank padding above the cards. The pointer cursor indicates the stage's pause action, but `d.on(row, 'pointerdown', ...)` adds `data-clicks` to the entire padded row. The stage ignores that click even though the click has no action there. The stage should pause or resume when its empty area is clicked.
- evidence: read
- severity: low
- fix: none
- size: line
- cause: capture-release handler claims clicks across the whole row
- confidence: sure

## Files read

site/src/live/examples/crossfade.ts
site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/reveal.ts

<!-- done: 2 findings, files read: 4 -->
