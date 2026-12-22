## Repeated switches accumulate muted voices while the crossfade is paused
- where: site/src/live/examples/crossfade.ts:85 (switch click handler)
- scenario: Start a crossfade, pause the mix in the debug panel before the fade finishes, and keep pressing Switch. Each handoff mutes the old outgoing voices and cues replacements, but those old voices already have an outgoing fade and the engine ignores the second fade request. Since mix time does not advance, their existing fades never finish. The live voice list grows with clicks even though the picture still needs only the visible contributions.
- evidence: read
- severity: medium
- fix: site/src/live/handoff.ts
- size: function
- cause: muted outgoing voices retain their original fade deadline
- confidence: sure

## A switch near the end of a crossfade briefly reduces dot opacity
- where: site/src/live/examples/crossfade.ts:85 (switch click handler)
- scenario: Switch to pulse, then switch back on a frame where the outgoing wave still has weight 0.003 and pulse has weight 0.997. The handoff discards the wave contribution below 1/256, then starts the incoming wave at zero. Total coverage jumps from 1 to 0.997 and stays below 1 during the new transition. Switching should preserve the currently displayed blend and keep the dots opaque.
- evidence: read
- severity: low
- fix: site/src/live/handoff.ts
- size: line
- cause: cutoff drops coverage before the incoming fade starts
- confidence: sure

## Files read

site/src/live/examples/crossfade.ts
site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/reveal.ts

<!-- done: 2 findings, files read: 4 -->
