## The frame comparison runs three independent playback clocks
- where: site/src/live/guides/frame-loop-grid.ts:55 (demo setup)
- scenario: Start the comparison or resume after pausing at rate zero. The raw and grid lanes sync on the first display frame, while the capped lane can wait for the ticker's next slot and establish its rebased host time there. The sweeps can therefore compare different elapsed times as well as different sampling policies. The repository requires multiple mixes in a demo to share a transport.
- evidence: read
- severity: medium
- fix: 
- size: design
- cause: independent transports for the comparison lanes
- confidence: sure

## The pose-rate readout can stay above zero indefinitely at rate zero
- where: site/src/live/guides/frame-loop-grid.ts:122 (count)
- scenario: Let all three lanes run, then move Rate to zero and leave the page focused. Once all mixes are inert, the demo loop stops calling count, so the readout can keep showing the last nonzero counts even after a full second with no pose changes.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: wall-time expiry only runs on playback frames
- confidence: sure

## Releasing the scrubber while the demo is paused hides the recorded future
- where: site/src/live/guides/scrubbing.ts:77 (timeline released callback)
- scenario: Click a dot, let its hop finish, then pause the demo with the stage control. Drag the scrubber to before the hop and release. The release assigns the sought time to latest and the next paint makes that time the slider maximum and labels it live. The stage remains paused and the tape still contains the hop, but a second drag cannot reach it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: resetting the recorded high-water mark on release
- confidence: sure

## Clicking a dot during a panel hold can hide history before the cue runs
- where: site/src/live/guides/scrubbing.ts:73 (dot click handler)
- scenario: Let the guide play past its initial bob cue without clicking a dot, then use the debug panel to hold and rewind to an earlier pose after that cue. Click a dot in the guide. The panel queues the new cue until it frees the hold. There are no future tape calls at the rewound position, so the click handler immediately resets latest and removes the recorded interval from the slider even though the pending cue has not changed it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: using absence of future calls as proof of a completed branch
- confidence: sure

## Files read
site/src/live/guides/frame-loop-grid.ts
site/src/live/guides/scrubbing.ts

<!-- done: 4 findings, files read: 2 -->
