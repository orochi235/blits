## Starting the light show after a pause schedules its looks on the wrong clock
- where: site/src/live/examples/light-board-looks.ts:61 (take)
- scenario: Select a manual look, pause playback for several seconds, resume, then click Run the show. The automatic schedule uses mix.now as the basis for each start, but cue interprets start as a host timestamp. The elapsed host time spent paused skews the actual cue starts while the selected-button logic still uses the intended mix times. The first automatic look can already be partway through or past its fade-in when the board says it has just started. Starting the show while paused can also pin future starts to the host clock and compress their spacing on resume.
- evidence: read
- severity: medium
- size: design
- cause: mix times passed to a host-time cue option
- confidence: sure

## A debugger seek leaves the light board frozen when the page's outer Pause is active
- where: site/src/live/examples/light-board.ts:265 (start)
- scenario: Let the show reach Cool, pause the demo using the outer stage control, then seek back to Warm in the debug panel. The transport seeks but the canvas and pressed look button only update inside the suspended frame loop. They should show the sought look immediately.
- evidence: read
- severity: medium
- size: function
- cause: no seek listener for drawing or updating controls
- confidence: sure

## Stack-order retains replaced mixes indefinitely while playback is paused
- where: site/src/live/examples/stack-order.ts:387 (retire)
- scenario: Click the demo's Pause and keep swapping adjacent discs or changing modes. Each click builds two more mixes and retains them in pairs and kept. Every drop occurs at the same mix time, so the horizon never passes any drop and retire never closes the replaced mixes, even after the history window has aged out their paused frames. On WebGPU this also keeps the old GPU sides and their buffers alive.
- evidence: read
- severity: medium
- size: design
- cause: retirement only checks the mix-time horizon
- confidence: sure

## Stack-order clears the new GPU grids without drawing them when the stage is held
- where: site/src/live/examples/stack-order.ts:409 (rebuild)
- scenario: Pause the outer stage, then click a mode or swap two discs. The buttons and caption immediately show the new pair and display destroys and recreates its GPU grids, but rebuild never renders them. The canvases and percentage cannot show the new comparison until the stage resumes or a debugger seek triggers render. Mode and order changes should update the comparison at the held time.
- evidence: read
- severity: medium
- size: function
- cause: control handlers rely on a suspended frame loop to finish rendering
- confidence: sure

## The sequence loop restores the opening rate on every lap
- where: site/src/live/examples/sequence.ts:168 (frame callback)
- scenario: Change the mix's playback rate after the opening frame, then let the score cross its loop boundary. The automatic seek restores the rate recorded at the opening, then the next lap starts at that rate. CLAUDE.md requires a rate write after the seek so looping a score carries the playback rate into the new lap.
- evidence: read
- severity: low
- size: line
- cause: missing playback rate write after the loop seek
- confidence: sure

## Files read

site/src/live/examples/inks.ts
site/src/live/examples/light-board-looks.ts
site/src/live/examples/light-board.ts
site/src/live/examples/sequence.ts
site/src/live/examples/stack-order.ts

<!-- done: 5 findings, files read: 5 -->
