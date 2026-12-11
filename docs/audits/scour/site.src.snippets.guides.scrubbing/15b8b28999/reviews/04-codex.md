## The projection example leaves the debug panel without seek history
- where: site/src/snippets/guides/scrubbing/project.ts:14 (mix setup)
- scenario: Run the named cards mix in a page with the debug panel and try to seek it → the mix has no history or tape, so the panel cannot seek it. CLAUDE.md requires example mixes to provide history for the panel even when their own operation can run without it.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/scrubbing/project.ts
- size: line
- cause: missing mix history
- confidence: sure

## The scrubber keeps aging its history while the thumb is held
- where: site/src/snippets/guides/scrubbing/seek.ts:27 (frame)
- scenario: With ten seconds of recorded history, press the thumb at its current maximum and hold it still before dragging → pointerdown records the ID but does not stop sync until a changed input arrives. The minimum keeps advancing and can discard the start of the range that was visible when the thumb was grabbed. The range should stay available from pointerdown through release.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/scrubbing/seek.ts
- size: function
- cause: pause starts only after input changes the value
- confidence: sure

## A stationary click ends an active keyboard scrub without a focus change
- where: site/src/snippets/guides/scrubbing/seek.ts:54 (endDrag)
- scenario: Focus the slider, seek back with an arrow key, then click and release its thumb without moving it → pointerup calls resume and the next frame moves the upper bound down to the resumed playhead. The user loses the recorded range available for further forward keyboard scrubbing even though focus never left and the pointer made no edit.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/scrubbing/seek.ts
- size: function
- cause: pointer release resumes a keyboard-owned pause
- confidence: sure

## Removing the scrubber leaves its frame loop and window listeners active
- where: site/src/snippets/guides/scrubbing/seek.ts:35 (frame)
- scenario: Install the example in a mounted card view and remove the view while the document stays open → each queued frame schedules another, retaining the detached slider and its mix, and the window handlers remain installed. Reopening the view creates another set. The loop and listeners should end when the view is removed.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/scrubbing/seek.ts
- size: design
- cause: frame and listener registrations have no teardown
- confidence: sure

## Removing the transport view leaves both mixes syncing indefinitely
- where: site/src/snippets/guides/scrubbing/transport.ts:46 (frame)
- scenario: Install the example in a view with the back button, then remove the view while the document stays open → the frame callback continues to schedule itself and retains the transport and both mixes after the view is gone. The scheduled frame should be canceled when the view is torn down.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/scrubbing/transport.ts
- size: design
- cause: self-scheduling frame has no teardown
- confidence: sure

## Files read

site/src/snippets/guides/scrubbing/project.ts
site/src/snippets/guides/scrubbing/seek.ts
site/src/snippets/guides/scrubbing/transport.ts

<!-- done: 5 findings, files read: 3 -->
