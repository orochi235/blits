## Switching loops while paused accumulates silent voices
- where: site/src/live/examples/crossfade.ts:85 (Switch button click handler)
- scenario: Pause or hold the demo, then repeatedly press Switch without advancing mix time. Each press replaces the contributing loop with a new fading copy. The previous fading copy gets weight zero, but its second fade request is ignored, so it stays live until the clock reaches the original fade deadline. The live voice list grows with every press and each subsequent click scans the accumulating list.
- evidence: read
- severity: medium
- fix: site/src/live/handoff.ts
- size: function
- cause: fading handles are silenced without being retired
- confidence: sure

## Files read

site/src/live/examples/crossfade.ts
site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/reveal.ts

<!-- done: 1 findings, files read: 4 -->
