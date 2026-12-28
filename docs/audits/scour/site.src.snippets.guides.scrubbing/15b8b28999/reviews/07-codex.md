## Releasing the slider temporarily strands the recorded future
- where: site/src/snippets/guides/scrubbing/seek.ts:36 (frame)
- scenario: Play to 8 seconds, drag back to 3, and let go. The first resumed frame sets the range maximum to about 3 seconds. Immediately grabbing the thumb again cannot reach the recorded 8-second pose, even though the mix still has that future on tape and the guide's live scrubber keeps it available.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/scrubbing/seek.ts
- size: function
- cause: playback cursor used as the recorded upper bound
- confidence: sure

## The scrubber teaches drawing directly from the input handler
- where: site/src/snippets/guides/scrubbing/seek.ts:54 (scrubber input handler)
- scenario: A reader adds the pose drawing at the indicated location and drags while sync is paused. The drag redraws, but a debugger seek does not run the DOM input handler, so the displayed pose can stay stale. The demo contract calls for one paint callback shared by frames, seeks, and input.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/scrubbing/seek.ts
- size: design
- cause: pose redraw delegated to a DOM input handler
- confidence: sure

## The scrubber's standalone frame loop bypasses focus settling and teardown
- where: site/src/snippets/guides/scrubbing/seek.ts:28 (frame)
- scenario: Copy the listing into a site demo with the card animation it is meant to scrub. On blur it immediately stops syncing at its current pose and never fades the mix gain toward rest. Removing the demo also leaves the self-scheduling frame callback and global listeners alive. The site demo loop handles focus settling and releases frame and input registrations on stop.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/scrubbing/seek.ts
- size: design
- cause: unmanaged frame and input lifecycle
- confidence: sure

## The transport's standalone frame loop bypasses focus settling and teardown
- where: site/src/snippets/guides/scrubbing/transport.ts:53 (frame)
- scenario: Copy the transport listing into a demo and switch focus mid-drop. Sync stops immediately, so neither the letters nor the lamps settle to rest. Removing the demo leaves its frame callback and global focus listeners active. The site loop expects both member mixes as settle targets and cancels its frame and listeners on stop.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/scrubbing/transport.ts
- size: design
- cause: unmanaged transport frame and input lifecycle
- confidence: sure

## Files read

site/src/snippets/guides/scrubbing/project.ts
site/src/snippets/guides/scrubbing/seek.ts
site/src/snippets/guides/scrubbing/transport.ts

<!-- done: 4 findings, files read: 3 -->
