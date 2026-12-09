## Changing previews while paused keeps obsolete mixes indefinitely
- where: site/src/live/examples/preview-picks.ts:17 (follow)
- scenario: Pause either picker, then keep switching thumbnails over a long session. Each selection retains a mix and its voices in `kept`. The transport retires old paused frames by host time, but since all picks have the same mix time and the horizon cannot advance beyond the paused time, this loop never discards them. Only choices reachable from retained history should remain.
- evidence: read
- severity: medium
- fix: src/types/transport.ts, src/engine/time/transport/transport.ts
- size: design
- cause: preview retention ignores the transport's paused frame retention
- confidence: sure

## Picking a thumbnail while the stage is paused leaves the large preview undrawn
- where: site/src/live/examples/blend-modes.ts:351 (choose), site/src/live/examples/number-rules.ts:347 (choose)
- scenario: Use the stage's Pause button below either demo, then click a different thumbnail. The caption and pressed state change immediately, but the CPU canvas keeps the old image and the GPU canvas is destroyed and reconfigured without drawing the new image. The stage hold has stopped the frame callback, which is the only place that calls `draw()`. The next preview should appear while the stage stays paused.
- evidence: read
- severity: medium
- fix: none beyond the files above
- size: function
- cause: selection redraw depends on the suspended frame loop
- confidence: sure

## Rewinding a picker restores a large mix the debug panel can no longer inspect
- where: site/src/live/examples/blend-modes.ts:344 (preview selection callback), site/src/live/examples/number-rules.ts:340 (preview selection callback)
- scenario: With the debug panel open, select another thumbnail and seek the thumbnail mix back to a frame before that choice. The large preview returns to the first choice, but its mix was closed when replaced and the other large mix is closed as the first one is restored. The visible large preview disappears from the panel and loses its GPU side even though it is active again.
- evidence: read
- severity: medium
- fix: site/src/live/examples/preview-picks.ts
- size: design
- cause: a rewindable preview is permanently closed on replacement
- confidence: sure

## Lighter Color is presented as order independent even at its partially covered crossings
- where: site/src/live/examples/blend-modes.ts:89 (ORDERED)
- scenario: Pause the blue disc in the middle, where it fully covers cells at the inner antialiased edges of the orange bands. Over the mid-ramp both colors are lighter than the base, and orange is lighter than blue. Laying blue first then partly covered orange leaves some orange, while at sufficiently low orange coverage laying orange first keeps the intermediate color below blue and the fully covered blue replaces it. The two crossings can differ despite the page's promise that unmarked modes look alike.
- evidence: read
- severity: low
- fix: none beyond the file above
- size: line
- cause: the ordering classification ignores partial coverage
- confidence: likely

## A later pick at the same paused time masks an earlier pick during replay
- where: site/src/live/examples/preview-picks.ts:18 (follow)
- scenario: In either picker, pause with its own Play/Pause control, select two different thumbnails several animation frames apart, and rewind in the panel to before both choices. Play the recorded frames forward. When the first choice replays, the transport's new sequence number is already greater than both original choice sequence numbers and mix time is the same for both. The lookup takes the second choice, whose voices are still parked, and returns without displaying the first. The old thumbnail stays selected until the second choice replays. Clicking another thumbnail in that interval also tries to drop the already dropped old mix.
- evidence: read
- severity: medium
- fix: site/src/live/examples/blend-modes.ts, site/src/live/examples/number-rules.ts
- size: design
- cause: eligibility is checked only after selecting by original frame number
- confidence: likely

## The playing sequence advances faster than the slider can seek backward by keyboard
- where: site/src/live/examples/sequence.ts:112 (slider input and change handlers)
- scenario: Focus the slider partway through normal playback and press Left Arrow repeatedly. The native range step is 1 ms, and each keyboard change immediately releases the hold because there is no pointer. Even at ordinary keyboard repeat rates the mix advances more than 1 ms between changes, so the thumb moves forward overall while the user is trying to scrub backward.
- evidence: read
- severity: low
- fix: none beyond the file above
- size: function
- cause: keyboard scrubbing uses the default one-millisecond step while playback resumes between edits
- confidence: likely

## Dragging the sweep slider while the stage is paused leaves the disc at its old position
- where: site/src/live/examples/blend-modes.ts:266 (start), site/src/live/examples/number-rules.ts:265 (start)
- scenario: Use the stage's Pause button, then drag the sweep slider to a visibly different part of the sweep. The slider's input handler seeks the sweep voices, but the stopped frame loop never draws the new pose. The slider and the visible disc disagree until the stage resumes.
- evidence: read
- severity: medium
- fix: site/src/live/play.ts
- size: function
- cause: voice scrubs have no redraw path while the stage frame loop is held
- confidence: sure

## Files read

site/src/live/examples/blend-modes.ts
site/src/live/examples/number-rules.ts
site/src/live/examples/preview-picks.ts
site/src/live/examples/sequence.ts

<!-- done: 7 findings, files read: 4 -->
