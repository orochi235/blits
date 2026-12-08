## Keyboard scrubbing snaps the thumb to the right edge after every keypress
- where: site/src/live/guides/scrubbing.ts:81 (release)
- scenario: Focus the slider and press Left, then press Left again after the next frame. The native keyboard change commits on each keypress, so release resumes the mix and the next frame sets both the slider maximum and value to the new mix time. The second Left starts from the right edge again, so successive presses cannot walk back through the fixed history range or move forward over it with Right.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: keyboard changes treated as completed pointer drags
- confidence: sure

## Scrubbing a paused demo changes mix time without redrawing the dots
- where: site/src/live/guides/scrubbing.ts:70 (seek)
- scenario: Let history accumulate, click the guide's Pause button, then drag the still-enabled slider back over a recorded hop. The input handler seeks the mix but the host hold has stopped the only frame callback that draws poses and updates the label. The thumb moves while the dots, ghosts and label stay on the old frame until Play is pressed. Seeking should display the selected pose while playback remains paused.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: scrub rendering depends on the playback loop
- confidence: sure

## Stopping the demo directly leaves its controls mounted
- where: site/src/live/guides/scrubbing.ts:57 (demo setup)
- scenario: Mount the demo via its exported runner, call the returned stop function, and mount it again in the same root. The first wrapper remains with stale inert controls and a second wrapper is appended. The runner's teardown contract says it undoes setup. The guide's React host explicitly clears the root, so the stale controls are visible to direct callers that rely on the runner's own cleanup.
- evidence: read
- severity: low
- fix:
- size: line
- cause: appended wrapper has no registered cleanup
- confidence: sure

## Files read

site/src/live/guides/scrubbing.ts

<!-- done: 3 findings, files read: 1 -->
