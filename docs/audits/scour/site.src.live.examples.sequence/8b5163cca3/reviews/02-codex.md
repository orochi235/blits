## The sequence retains an unbounded frame history during debugger playback
- where: site/src/live/examples/sequence.ts:57 (demo setup)
- scenario: Open the sequence in the debug panel, hold its mix, and let the hold play at rate 1 while the example remains visible. The frame loop keeps syncing, the held check at line 95 bypasses the normal wrap, and the infinite history window retains every new transport frame for as long as playback runs. The short score should remain scrubbable without retaining an unlimited tail of post-score frames in memory.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: infinite history window with uncapped debugger playback
- confidence: sure

## The sequence slider cannot scrub while the debug panel holds the mix
- where: site/src/live/examples/sequence.ts:86 (demo setup)
- scenario: Pause the sequence from the debug panel during its first slide, then drag the example's Time slider to 1500 ms. The slider sends a host seek, which the debugger hold defers until it is freed. The input repaint resets the slider to the old mix time and keeps the old bar positions, then freeing the debugger applies the queued seek. The slider should move the held pose immediately or be unavailable while the debugger owns seeking.
- evidence: read
- severity: medium
- fix: site/src/live/play.ts
- size: function
- cause: the timeline issues host seeks during a debugger hold
- confidence: sure

## Files read
site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/reveal.ts
site/src/live/examples/sequence.ts
<!-- done: 2 findings, files read: 4 -->
