## Switching repeatedly while paused retains superseded fade voices
- where: site/src/live/examples/crossfade.ts:85 (click handler)
- scenario: Switch once, pause the mix midway through the fade in the panel, and keep clicking Switch. The outgoing voice still has positive weight at the frozen time, so each handoff replaces it with a new fading copy. The superseded copy is set to zero, but its second whole-voice fade is ignored because it is already fading. With mix time frozen, these copies never reach their fade ends and stay in the live voice list, which grows with each click. Superseded copies should be retired when replaced.
- evidence: read
- severity: medium
- fix: site/src/live/handoff.ts
- size: function
- cause: superseded voices remain scheduled until their original fade ends
- confidence: sure

## Files read

site/src/live/examples/crossfade.ts
site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/reveal.ts

<!-- done: 1 findings, files read: 4 -->
