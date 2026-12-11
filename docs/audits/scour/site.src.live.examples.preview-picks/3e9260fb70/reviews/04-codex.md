## The darkerColor preview omits the ordered label even where the crossings differ
- where: site/src/live/examples/blend-modes.ts:90 (ORDERED)
- scenario: Select darkerColor and watch the disc cross the orange bands on the light half of the ramp. At a partially covered blue disc edge over a fully covered orange band, placing orange first lets blue darken the orange, while placing blue first can leave a color lighter than orange that the top band then replaces. The caption leaves off “ordered” even though the two crossings can differ.
- evidence: read
- severity: low
- fix:
- size: line
- cause: hand-maintained ordering labels omit a visibly order-dependent mode
- confidence: sure

## Branching after a rewind leaves abandoned preview mixes attached
- where: site/src/live/examples/preview-picks.ts:28 (keep)
- scenario: Pick B after starting with A, rewind the debugger to before B, and pick C. Rewind parks B's future voices but leaves its mix joined. The click drops A, cuts off B's recorded cues and removes B from kept, but never drops B from the transport. Repeating this pattern accumulates empty mixes in the transport for the lifetime of the demo.
- evidence: read
- severity: medium
- fix: site/src/live/examples/blend-modes.ts, site/src/live/examples/number-rules.ts
- size: design
- cause: truncation drops preview metadata without retiring abandoned transport members
- confidence: sure

## The sequence stays frozen after a keyboard adjustment ends
- where: site/src/live/examples/sequence.ts:140 (change handler)
- scenario: Focus the slider, press and release an arrow key, and leave focus on the slider. The input handler holds playback, and the keyboard flag prevents change from releasing it. With no keyup handler, playback stays frozen until blur or another interaction instead of resuming when the adjustment ends.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: keyboard scrub has no matching release event
- confidence: sure

## Seeking forward can replay a replacement before the picker recognizes it
- where: site/src/live/examples/preview-picks.ts:17 (follow)
- scenario: Let the demo run for a few seconds between choosing A and choosing B. In the panel, rewind to a frame showing A and then seek directly to a time after the B click. The transport replays the drop and cues without recreating all the intervening animation frames, so its new sequence number can be below B's original sequence number. The picker keeps showing A even though the transport has dropped it. Clicking a thumbnail in that state tries to drop A again and throws.
- evidence: read
- severity: medium
- fix: site/src/live/examples/blend-modes.ts, site/src/live/examples/number-rules.ts
- size: design
- cause: recorded frame numbers used as stable identities across replay
- confidence: sure

## Preview history grows indefinitely while playback is paused
- where: site/src/live/examples/preview-picks.ts:16 (follow)
- scenario: Pause with the demo's Play/Pause button and keep clicking different thumbnails, leaving a frame between clicks. The transport continues to number frames and sheds old frames at the held time, but the mix-time horizon does not move. Every selection at that time stays in kept, including its mix and handles after the corresponding frame has become unreachable.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: history pruning only uses mix time and ignores expired frames at the same time
- confidence: sure

## Restored large previews disappear from the debug panel
- where: site/src/live/examples/blend-modes.ts:351 (start preview callback)
- scenario: Select a new mode or number rule and rewind to the previous large preview. The restored mix supplies the large canvas again, but it was closed when replaced and is never registered again. The panel lists the thumbnail mix but cannot inspect the mix producing the large canvas.
- evidence: read
- severity: low
- fix: site/src/live/examples/number-rules.ts, site/src/live/examples/preview-picks.ts
- size: design
- cause: debugger registration is retired while a preview can still be restored
- confidence: sure

## The sequence leaves its playback rate to the historical seek
- where: site/src/live/examples/sequence.ts:168 (frame callback)
- scenario: When playback crosses the end, the demo seeks to opening but makes no rate write. A historical seek restores the rate recorded at the opening, so a rate selected after the opening is not preserved across a lap. The repository requires a seek plus a rate write for a whole-score loop.
- evidence: read
- severity: low
- fix:
- size: line
- cause: lap omits the playback rate write
- confidence: sure

## Both pickers skip the focus-loss fade for their transport mixes
- where: site/src/live/examples/number-rules.ts:397 (start frame options)
- scenario: Switch away from either picker while its disc is crossing a band. The loop stops immediately with the current image still visible because the demo opts out of settling. Neither picker's controls seek the whole transport backward. They seek individual disc voices, so the demo's own playback controls do not require the whole-mix rewind exception to the documented focus-loss fade.
- evidence: read
- severity: low
- fix: site/src/live/examples/blend-modes.ts
- size: line
- cause: the whole-mix rewind exception is applied to voice scrubbing
- confidence: sure

## Files read

site/src/live/examples/blend-modes.ts
site/src/live/examples/number-rules.ts
site/src/live/examples/preview-picks.ts
site/src/live/examples/sequence.ts

<!-- done: 8 findings, files read: 4 -->
