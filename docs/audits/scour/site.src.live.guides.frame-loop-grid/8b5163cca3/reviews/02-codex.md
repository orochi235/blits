## The comparison lanes accumulate different playback times after resuming
- where: site/src/live/guides/frame-loop-grid.ts:140 (demo setup)
- scenario: Pause the live stage while the capped ticker is between accepted frames, then resume before its next frame would be due. The loop rebases all three independent clocks, but the raw and gridded mixes consume that rebase on the first resumed frame while the capped mix consumes it later. The capped lane loses additional playback time on each such resume. The lanes should compare sampling of one shared playback clock, as required by CLAUDE.md.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: independently rebased lane clocks
- confidence: sure

## The poses-per-second readout can stay nonzero indefinitely after setting the rate to zero
- where: site/src/live/guides/frame-loop-grid.ts:116 (count)
- scenario: Let the lanes run for a few seconds, then set Rate to 0. Once all three mixes become inert, the demo loop sleeps. Old entries only expire inside count, so the last nonzero counts can remain visible long after a full second has passed without any pose changes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: wall-time expiry depends on animation frames
- confidence: likely

## Releasing the scrubber hides recorded future hops from the next drag
- where: site/src/live/guides/scrubbing.ts:76 (demo setup)
- scenario: Click a dot, drag back two seconds, release, then grab the slider again before playback reaches the hop. The release handler resets latest to the rewind point. The next drag's maximum is only as far as playback has since advanced, so End or dragging to the right edge cannot reach the hop even though it remains on the tape. Releasing should resume playback while preserving access to the recorded range until a new cue branches it.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: release resets recorded range without branching
- confidence: sure

## Files read

site/src/live/guides/frame-loop-grid.ts
site/src/live/guides/scrubbing.ts

<!-- done: 3 findings, files read: 2 -->
