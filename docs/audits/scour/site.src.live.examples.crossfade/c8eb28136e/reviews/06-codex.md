## Repeated switches while paused accumulate silent fading voices
- where: site/src/live/examples/crossfade.ts:85 (click handler)
- scenario: Switch to Pulse, pause the mix partway through the fade in the debug panel, and keep pressing Switch. Each handoff zeros the old fading voices, but their fade calls are ignored because they are already fading. The audible contributions are then cued again as new outgoing voices. The old voices cannot finish while mix time is paused, so the live list keeps growing and every click visits and records operations on an increasingly long list. Superseded voices should leave the live mix immediately.
- evidence: read
- severity: medium
- fix: site/src/live/handoff.ts
- size: function
- cause: silent outgoing voices retain their original fade deadlines
- confidence: sure

## Interrupting near a fade endpoint discards a visible contribution
- where: site/src/live/examples/crossfade.ts:85 (click handler)
- scenario: Switch from Wave to Pulse, pause in the debug panel, and seek to 4 ms after that switch. Pulse has positive weight (4/1200) below handoff's 1/256 cutoff. Switch back to Wave while paused. Handoff clears the pulse and omits its continuation, so the transform and color lose the pulse's contribution at the click. The replacement fade should begin at the pose that was on screen.
- evidence: read
- severity: low
- fix: site/src/live/handoff.ts
- size: line
- cause: positive weights discarded at handoff
- confidence: sure

## Files read

site/src/live/examples/crossfade.ts
site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/reveal.ts

<!-- done: 2 findings, files read: 4 -->
