## Repeated switches while paused accumulate silent voices
- where: site/src/live/examples/crossfade.ts:85 (click handler)
- scenario: Pause the mix in the debug panel and click the switch repeatedly. Each handoff re-cues the still-visible source as a new fading voice. Its previous copy is zeroed, but the whole-voice fade call returns early for an already fading voice. With the mix stopped, that copy never reaches its fade deadline. The active voice list and the work of each click grow with every switch at the same mix time. Superseded voices should leave the active mix when their replacements take over.
- evidence: read
- severity: medium
- fix: site/src/live/handoff.ts
- size: function
- cause: retirement uses an idempotent fade on an already fading voice
- confidence: sure

## Switching again can drop a visible contribution and leave a coverage dip
- where: site/src/live/examples/crossfade.ts:85 (click handler)
- scenario: Seek the panel to just before the end of the 1200 ms wave-to-pulse fade and switch back while the outgoing wave has positive weight below 1/256. The handoff drops that wave but uses its reduced pulse weight as-is. At the switch, the new wave starts at zero, so the dots lose the remaining wave displacement and color coverage. The switch should carry the full current mixture into the next fade.
- evidence: read
- severity: low
- fix: site/src/live/handoff.ts
- size: line
- cause: positive weights below the handoff cutoff are discarded
- confidence: sure

## Files read

site/src/live/examples/crossfade.ts
site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/reveal.ts

<!-- done: 2 findings, files read: 4 -->
