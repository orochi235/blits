## The pose counter freezes at a nonzero value when the rate slider pauses the lanes
- where: site/src/live/guides/frame-loop-grid.ts:148 (frame sync callback)
- scenario: Let the lanes run for a few seconds, then drag Rate to 0 and wait. The loop sleeps once all three mixes are inert, so the one-second window stops expiring and the readout keeps showing the old positive counts indefinitely. After one second with no new poses it should show zero.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: wall-time window only expires on animation sync
- confidence: sure

## The pose counter samples in sync instead of measuring what the guide draws
- where: site/src/live/guides/frame-loop-grid.ts:116 (count)
- scenario: Pause the demo and seek a lane in the panel. The loop calls paint, which draws the sought pose without updating the counter's last-drawn baseline. That pose never enters the readout when drawn, and the next sync can credit a pose change that already appeared during the seek. CLAUDE.md also requires probes to live on the drawing side of the frame boundary.
- evidence: read
- severity: low
- fix: site/src/live/loop.ts, site/src/live/demo.ts
- size: design
- cause: separate sampling path bypasses paint-only frames
- confidence: sure

## One rate slider changes three independent mix clocks at different instants
- where: site/src/live/guides/frame-loop-grid.ts:110 (rate input handler)
- scenario: Move Rate from 1 to 0.5 between capped ticks. Raw and grid have synced to a newer host timestamp than the capped lane, so the rate change is anchored earlier in the capped mix and the clocks stay out of phase even after its next tick. The demonstration is meant to compare sampling of the same motion, and CLAUDE.md requires several mixes in a demo to share a transport.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: independent transport clocks anchor the same rate write separately
- confidence: sure

## Releasing the scrubber hides recorded hops that are still ahead
- where: site/src/live/guides/scrubbing.ts:78 (timeline released callback)
- scenario: Hop a dot near the live edge, drag back several seconds, release, and grab the slider again before the hop replays. The release sets the slider's maximum to the rewound time even though the future hop is still on the tape. The second drag cannot go directly forward to the recorded hop, and the readout says live even while playback is still catching up to the recorded edge.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: releasing the slider discards the remembered edge before a branch changes
- confidence: sure

## Files read
site/src/live/guides/frame-loop-grid.ts
site/src/live/guides/scrubbing.ts

<!-- done: 4 findings, files read: 2 -->
