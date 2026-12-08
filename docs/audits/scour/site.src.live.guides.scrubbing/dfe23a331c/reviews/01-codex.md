## Keyboard scrubbing snaps back to the live edge between keystrokes
- where: site/src/live/guides/scrubbing.ts:80 (seek and release handlers)
- scenario: Focus the range after several seconds of playback and press Left twice, with a frame between presses. Each keyboard adjustment emits input and change, so the next frame resets the thumb to the maximum. The second press starts at the live edge again instead of moving farther back from the first target. Holding Left likewise repeatedly seeks near the edge instead of traversing the range.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: Every range change resumes playback and the next frame resets the keyboard's starting value.
- confidence: sure

## Scrubbing a paused demo moves the mix without updating the dots
- where: site/src/live/guides/scrubbing.ts:85 (frame callback)
- scenario: Let the demo build history, click the stage Pause button, then move the still-enabled scrubber to a time when a dot was hopping. The input handler seeks the mix, but the dots, ghosts, and readout stay at the old frame until Play. A seek should display the selected pose even while the stage is paused.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: Drawing runs exclusively in the stage loop, which stops on Pause.
- confidence: sure

## Stopping the demo leaves its controls on a reused root
- where: site/src/live/guides/scrubbing.ts:57 (demo setup)
- scenario: Call the exported runner on a root, call its returned stop function, then run it again on the same root. The original seven dot buttons and slider remain visible but inert next to the new controls. The runner's teardown contract says it clears what it built. The site's Live wrapper clears its own root and masks the problem there.
- evidence: read
- severity: low
- fix:
- size: line
- cause: The appended wrapper has no registered teardown.
- confidence: sure

## A hop clicked before the first frame can expire before it appears
- where: site/src/live/guides/scrubbing.ts:64 (dot click handler)
- scenario: Mount the demo more than 600 ms after navigation and activate a dot before its first animation frame, for example when a client activates the button immediately after mounting. The mix cues the 600 ms hop at time zero. The first sync uses the current frame timestamp, already past the hop's end, so the click produces no visible hop.
- evidence: read
- severity: low
- fix:
- size: line
- cause: Dot controls can cue a one-shot voice before the initial sync.
- confidence: sure

## An interrupted drag can leave playback held after focus returns
- where: site/src/live/guides/scrubbing.ts:82 (scrubber release listeners)
- scenario: Start dragging the slider and switch to another application before releasing the button. If the browser loses the gesture without delivering a change or pointercancel to the input, returning to the page restarts the frame loop but leaves held true. The mix stays at the selected time until another scrub is committed. Losing focus should end the interrupted interaction so playback can resume when the page regains focus.
- evidence: read
- severity: low
- fix:
- size: line
- cause: Focus loss has no release handler for an outstanding scrub.
- confidence: likely

## Files read

site/src/live/guides/scrubbing.ts

<!-- done: 5 findings, files read: 1 -->
