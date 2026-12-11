## A captured pen drag keeps the original card glowing
- where: site/src/live/examples/glow.ts:54 (pointermove listener)
- scenario: On a touchscreen that implicitly captures direct pen input, press Channel with a stylus and drag onto Patch. Capture keeps delivering moves to Channel and suppresses boundary events. The touch-only coordinate hit test never runs for the pen, so Channel remains raised until capture ends instead of the glow following the stylus to Patch.
- evidence: read
- severity: low
- fix: site/src/live/examples/glow.test.ts
- size: function
- cause: captured-pointer tracking assumes only touch can capture
- confidence: sure

## Files read

site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/retheme.ts
site/src/live/examples/reveal.ts

<!-- done: 1 findings, files read: 4 -->
