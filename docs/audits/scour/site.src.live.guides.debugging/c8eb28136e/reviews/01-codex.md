## The voice readout can omit a newly queued Hop throughout its pending phase
- where: site/src/live/guides/debugging.ts:160 (paint)
- scenario: With both idle voices running, press Hop four times within 400 ms. The readout switches from five detailed rows to four and a summary. The last two hops are hidden, so the fourth press never shows the newly cued voice as pending. Keep a detailed row for the newest hop so repeated presses still demonstrate the pending state.
- evidence: read
- severity: low
- size: function
- cause: capped cue-order display drops the newest voices
- confidence: sure

## Demo controls make unrecorded edits while the panel holds a rewound mix
- where: site/src/live/guides/scrubbing.ts:71 (dot click handler)
- scenario: Record a hop, rewind to before it with the panel, then click another dot without releasing the panel hold. The demo accepts the cue, but the hold mutes tape recording while a recorded call lies ahead. The click does not replace the old branch and the new hop cannot replay from the tape after another rewind. The debugging demo also leaves Hop and the idle toggle writable under the same hold. Disabling those edits during a hold would make their availability match the scrubber and avoid silently accepting unrecorded input.
- evidence: read
- severity: medium
- fix: site/src/live/guides/debugging.ts
- size: function
- cause: mutation controls ignore debugger hold
- confidence: sure

## Files read

site/src/live/guides/debugging.ts
site/src/live/guides/scrubbing.ts

<!-- done: 2 findings, files read: 2 -->
