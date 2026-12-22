## Forced colors hide the crossfade's color transition
- where: site/src/live/examples/crossfade.ts:101 (paint)
- scenario: Open the gallery with Windows High Contrast or browser forced-colors emulation and switch from wave to pulse. The browser forces both inline backgrounds to the same system color, so the dots move and scale but the documented blue-to-pink blend is invisible. The swatches in the inks demo preserve their authored colors in the same mode.
- evidence: read
- severity: medium
- fix: site/src/styles/examples.css
- size: line
- cause: forced-color adjustment on color samples
- confidence: sure

## A touch or pen drag that starts outside the card row cannot light a card
- where: site/src/live/examples/glow.ts:48 (demo setup)
- scenario: Start a touch or a pen contact on the stage just outside the row and drag onto a card without starting a browser scroll. The initial target implicitly captures the pointer. Its pointerdown never reaches the row's capture-release handler, and the card receives no pointerover while the contact is captured. Dragging onto the same card from inside the row lights it.
- evidence: read
- severity: low
- fix: none
- size: function
- cause: hover tracking depends on boundary events under external pointer capture
- confidence: sure

## Files read

site/src/live/examples/crossfade.ts
site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/reveal.ts

<!-- done: 2 findings, files read: 4 -->
