## Seeking while the demo is paused leaves the dots and ghosts on the old frame
- where: site/src/live/guides/scrubbing.ts:85 (demo frame callback)
- scenario: Let the demo play, click its Pause button, then drag the still-enabled range to an earlier pose → the input handler seeks the mix, but the dots, ghosts, and time readout remain frozen at the old display until the demo resumes. The seek should redraw the selected pose immediately while leaving playback paused.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: drawing is only scheduled by the playback loop, which the stage hold stops
- confidence: sure

## Returning the thumb to its starting value can leave playback held after release
- where: site/src/live/guides/scrubbing.ts:80 (scrubber listener registration)
- scenario: Drag the thumb left from the live endpoint, drag it all the way back, then release normally → a range control that commits only when the final value differs from its starting value sends input during the drag but no change on release. A normal release sends no pointercancel, so held remains true and the mix stops syncing until another interaction clears it. Playback should resume at the endpoint.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the drag lifecycle relies on a committed value change to detect normal release
- confidence: likely

## Keyboard scrubbing cannot move forward through recorded hops
- where: site/src/live/guides/scrubbing.ts:88 (demo frame callback)
- scenario: Focus the range, press Home or ArrowLeft to seek back, wait a frame, then press ArrowRight or End to move forward through the recorded hops → the first keystroke commits immediately and the next frame replaces both the range value and its maximum with the rewound playhead. The thumb is back at its maximum, so the forward key cannot seek into the recorded interval a pointer user can traverse in one drag.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: each keyboard commit ends the scrub and collapses the forward range on the next frame
- confidence: sure

## Files read

site/src/live/guides/scrubbing.ts

<!-- done: 3 findings, files read: 1 -->
