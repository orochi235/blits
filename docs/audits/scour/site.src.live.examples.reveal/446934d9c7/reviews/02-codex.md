## Stopping the hover demo leaves its cards in the root
- where: site/src/live/examples/glow.ts:22 (demo setup)
- scenario: Mount glow into an element, call its returned stop function, then mount it again into the same element → the old row remains at its last pose alongside the new row. The stop function should remove the row created by its run. The gallery clears the root separately, but the exported runner's stop function is also callable directly.
- evidence: read
- severity: low
- size: line
- cause: row insertion has no registered undo
- confidence: sure

## Stopping the reveal demo leaves its text in the root
- where: site/src/live/examples/reveal.ts:38 (demo setup)
- scenario: Mount reveal into an element, stop it while the letters are visible, and mount it again into the same element → the old text stays frozen beside the new animation. The stop function should remove the paragraph created by its run. The gallery clears the root separately, but the exported runner's stop function is also callable directly.
- evidence: read
- severity: low
- size: line
- cause: paragraph insertion has no registered undo
- confidence: sure

## Reveal can show the full phrase before the first animation frame
- where: site/src/live/examples/reveal.ts:41 (demo setup)
- scenario: The gallery starts the demo after loading its module and the browser paints before the queued animation-frame callback runs → every new span is fully opaque for that paint, then later letters disappear when the first probe applies their delayed poses. The spans should start transparent so the phrase only appears in stagger order.
- evidence: read
- severity: low
- size: line
- cause: initial opacity is deferred to the frame callback
- confidence: likely

## Reveal can wrap words between arbitrary letters
- where: site/src/live/examples/reveal.ts:39 (demo setup)
- scenario: Open the gallery in a narrow viewport or zoom until the phrase needs two lines → each character is a separate inline-block, so the browser may wrap between letters in a word. Wrapping should preserve words while their letters still animate independently.
- evidence: read
- severity: low
- size: function
- cause: character spans are direct inline-block siblings without word grouping
- confidence: sure

## Files read

site/src/live/examples/glow.ts
site/src/live/examples/reveal.ts

<!-- done: 4 findings, files read: 2 -->
