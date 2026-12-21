## A captured pen keeps highlighting the card where it first touched down
- where: site/src/live/examples/glow.ts:54 (demo setup)
- scenario: On a touchscreen that implicitly captures a direct-manipulation pen, press on the Channel card and drag the pen to Patch. Capture suppresses the boundary events and sends moves to the original hit element. The handler only hit-tests touch moves, so Channel remains raised instead of Patch.
- evidence: read
- severity: low
- fix:
- size: function
- cause: capture handling gated on touch pointer type
- confidence: likely

## Playing the sequence under the debug panel can grow frame history without a bound
- where: site/src/live/examples/sequence.ts:57 (demo setup)
- scenario: Hold the sequence in the debug panel and select ×1. The hold advances the clock, and the demo's lap check skips rewinding while the hold exists, so playback can advance indefinitely past 3200 ms. Every advancing frame is retained because the history window is infinite. Leaving the panel playing keeps allocating frame records even though the score has already finished.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: infinite frame retention on a playback path with no end
- confidence: sure

## Files read

site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/reveal.ts
site/src/live/examples/sequence.ts

<!-- done: 2 findings, files read: 4 -->
