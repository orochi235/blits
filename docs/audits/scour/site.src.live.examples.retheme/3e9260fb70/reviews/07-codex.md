## A captured pen drag leaves the glow on its starting card
- where: site/src/live/examples/glow.ts:54 (pointermove listener)
- scenario: On a direct-manipulation pen device that implicitly captures on contact, press one card and slide the pen onto another. Capture keeps events targeted at the first card and suppresses boundary events during the drag. The coordinate hit test only runs for touch, so the first card stays raised while the pen is over the second.
- evidence: read
- severity: low
- size: function
- cause: captured pointers handled only for touch
- confidence: sure

## Switching from Cycle to a nearly opposite brand can snap the preview hue
- where: site/src/live/examples/retheme.ts:18 (THEME)
- scenario: With Cycle active, choose Coral while the outgoing hue is nearly opposite Coral at the point where the two weighted chromas balance. The role interpolates the two source chroma vectors through or close to zero. The hue blend then normalizes that near-zero vector and applies the token's original chroma, so the preview can flip between saturated hues over a few frames of the 700 ms handoff.
- evidence: read
- severity: low
- size: line
- cause: straight OKLab interpolation for a hue-only handoff
- confidence: likely

## Files read

site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/retheme.ts
site/src/live/examples/reveal.ts

<!-- done: 2 findings, files read: 4 -->
