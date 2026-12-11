## The sequence loses the selected playback speed at the end of a lap
- where: site/src/live/examples/sequence.ts:166 (sequence frame callback)
- scenario: Change the sequence speed in the debug panel after the opening frame and let the sequence reach its end. The automatic seek restores the opening frame's rate, so the next lap starts at that earlier speed and can replay the recorded speed change later. The score-loop rule calls for writing the rate from the end of the lap after the seek.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: lap rewind omits the rate write
- confidence: sure

## A debug-panel seek leaves a paused light board showing the old look
- where: site/src/live/examples/light-board.ts:265 (start)
- scenario: Play through two light cues, pause with the outer demo control, and seek back to the earlier cue in the debug panel. The transport moves, but the canvas and the pressed look buttons update only inside the suspended frame loop, so they continue to show the later cue.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: rendering depends on frame delivery after a seek
- confidence: sure

## Changing the comparison while the demo is held leaves the canvases stale
- where: site/src/live/examples/stack-order.ts:426 (start)
- scenario: Pause with the outer demo control and click Multiply or swap neighboring discs. The labels update immediately, but the percent and CPU canvases retain the previous comparison until playback resumes. On WebGPU the change also destroys and reconfigures the old grids without drawing the replacements.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: control changes rebuild without requesting a render
- confidence: sure

## A paused stack comparison retains two mixes for every edit without a bound
- where: site/src/live/examples/stack-order.ts:391 (retire)
- scenario: Use the comparison's own Pause button, then repeatedly click blend-mode buttons or swap neighbors. Each edit creates a pair and drops the previous pair at the same transport time. The time-based horizon cannot pass that drop time while paused, so the pairs array and kept set keep growing, retaining each mix and its disc voices even through a burst of clicks on the same mode.
- evidence: read
- severity: medium
- fix: same file
- size: design
- cause: retention is bounded only by moving mix time
- confidence: sure

## An automatic spot can brighten after the operator selects Blackout
- where: site/src/live/examples/light-board-looks.ts:88 (leave)
- scenario: Click Blackout 100 ms into the automatic Cool look. Its spot is still ramping in through the periodic weight signal. The manual fade multiplies that advancing signal by a falling envelope, so around 350 ms after the click the spot's weight has risen from about 0.11 to 0.31. The outgoing fixture should fade from the contribution it had when the operator changed looks.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: the auto fade-in signal keeps advancing during manual fade-out
- confidence: likely

## Files read

site/src/live/examples/inks.ts
site/src/live/examples/light-board-looks.ts
site/src/live/examples/light-board.ts
site/src/live/examples/sequence.ts
site/src/live/examples/stack-order.ts

<!-- done: 5 findings, files read: 5 -->
