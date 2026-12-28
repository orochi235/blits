## The burst canvas accepts clicks that the held debugger cannot replay
- where: site/src/live/examples/burst.ts:86 (demo click handler)
- scenario: Use the panel to hold the mix and seek behind a recorded click, then click the canvas again. A fresh burst is cued at the held position, but the debugger suppresses recording the cue while the tape still has calls ahead. Another seek loses the new burst. The canvas should decline input at positions where the cue cannot be recorded, as the scrubbing guide does.
- evidence: read
- severity: low
- fix:
- size: function
- cause: input bypasses the debugger's tape guard
- confidence: sure

## Number Rules can discard recorded picker state during an unrecorded selection
- where: site/src/live/examples/number-rules.ts:337 (choose)
- scenario: Record several selections, hold the transport in the panel, and seek back to a recorded selection while calls remain ahead. Click another rule. The transport does not record the new membership changes, but previewPicks.keep truncates the cached selection intervals and closes any picks whose start is at or after the held time. Seeking through the intact tape can then restore a mix whose selection entry was removed, leaving the caption and large view on the wrong rule. Selection should be unavailable while the transport cannot record it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: preview history mutates while transport recording is suppressed
- confidence: sure

## Number Rules scrubbing accepts voice seeks that are lost on a panel seek
- where: site/src/live/examples/number-rules.ts:328 (start)
- scenario: With recorded interactions still ahead of a held panel position, drag the sweep slider. The slider seeks the live sweep handles, but the debugger suppresses the writes on the tape. Another panel seek restores the recorded sweep and loses the edit. Scrubbing should be unavailable at positions where the voice seeks cannot be recorded.
- evidence: read
- severity: low
- fix: site/src/live/play.ts
- size: function
- cause: sweep input has no guard for debugger-held history
- confidence: sure

## Number Rules leaves earlier GPU grids allocated when a later thumbnail fails to initialize
- where: site/src/live/examples/number-rules.ts:291 (start)
- scenario: If creating one thumbnail's WebGPU grid throws after earlier thumbnails succeeded, the map exits before installing the cleanup for any of the successful grids. Teardown closes the mix and removes the DOM, but never unconfigures those canvases or destroys their grid-owned buffers. Each successful grid should register teardown before another grid is created.
- evidence: read
- severity: low
- fix:
- size: function
- cause: cleanup is installed only after the entire batch succeeds
- confidence: sure

## Retheme accepts edits that disappear when the held panel seeks again
- where: site/src/live/examples/retheme.ts:177 (demo input handlers)
- scenario: Pick Teal and then Coral during playback, hold the clock in the panel, and seek back to Teal. Pick Plum or toggle Disabled. The handler changes the live voices, including retiring outgoing voices during a handoff, while the debugger suppresses recording. The next seek restores the old theme and loses the edit. Brand and Disabled controls should decline edits when those edits cannot be recorded.
- evidence: read
- severity: low
- fix:
- size: function
- cause: theme buttons bypass the debugger's tape guard
- confidence: sure

## White Balance sliders visibly accept edits the held panel cannot replay
- where: site/src/live/examples/white-balance.ts:166 (start)
- scenario: Move the correction slider during playback, then hold the clock in the panel and seek to a point before that move. Drag either weight slider. The image and readouts reflect the new live weights, but the debugger leaves the recorded future intact and does not record the new edits. Another seek restores the original weights. The sliders should be unavailable at positions where their writes cannot be recorded.
- evidence: read
- severity: low
- fix:
- size: function
- cause: weight inputs bypass the debugger's tape guard
- confidence: sure

## Files read

site/src/live/examples/burst.ts
site/src/live/examples/number-rules.ts
site/src/live/examples/retheme.ts
site/src/live/examples/white-balance.ts

<!-- done: 6 findings, files read: 4 -->
