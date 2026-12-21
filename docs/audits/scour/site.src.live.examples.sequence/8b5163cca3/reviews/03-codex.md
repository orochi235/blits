## A captured pen can leave the original card glowing while it drags across the row
- where: site/src/live/examples/glow.ts:54 (demo setup)
- scenario: On a direct-manipulation pen device with implicit pointer capture, press card A and drag to card B → captured events stay targeted at A and the touch-only move handler never hit-tests the pen position, so A stays raised while the pen is over B.
- evidence: read
- severity: low
- fix:
- size: function
- cause: Pointer capture handling is limited to touch.
- confidence: sure

## Playing the sequence past its endpoint in the debugger retains an unbounded frame history
- where: site/src/live/examples/sequence.ts:57 (demo setup)
- scenario: Hold the sequence in the debugger, start playback under the hold, and leave the visible stage running → sync continues recording frames after the 3200 ms endpoint because the lap is bypassed at line 95. The infinite retention window keeps every new frame even though the displayed bars and slider have already reached their endpoints.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: An unrestricted debugger run shares the sequence's infinite in-memory history.
- confidence: sure

## The sequence slider queues an invisible seek while the debugger holds the mix
- where: site/src/live/examples/sequence.ts:86 (demo setup)
- scenario: Pause the sequence in the debug panel, drag the demo's Time slider to a different position, and release it → the debugger hold defers the slider's mix seek, so paint restores the old slider value and the bars stay put. Freeing the debugger hold later applies the queued position and unexpectedly jumps the sequence. The control should either show the seek immediately or be disabled while the debugger owns seeking.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: The local timeline remains interactive when debugger control defers its seek calls.
- confidence: sure

## Files read

site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/reveal.ts
site/src/live/examples/sequence.ts

<!-- done: 3 findings, files read: 4 -->
