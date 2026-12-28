## Quick look changes cut still-visible spots out of the crossfade
- where: site/src/live/examples/light-board-looks.ts:108 (room)
- scenario: Let Warm finish fading in, select Chase, then select Warm again a few frames later. The two outgoing Warm spots and three outgoing Chase spots are still present when the new Warm needs two slots. The six-layer budget forces the first outgoing Warm spot to be cut at once, visibly snapping its pool instead of fading it out over 900 ms as the example describes.
- evidence: read
- severity: medium
- fix: site/src/live/examples/light-board.ts
- size: design
- cause: layer reclamation cuts an active fade
- confidence: sure

## Look buttons accept changes the debugger cannot replay
- where: site/src/live/examples/light-board.ts:197 (choose)
- scenario: Let the show play, choose Chase, then use the panel to hold and seek to before that choice. Click Blackout. The handler cues and fades voices while the held transport still has entries ahead, so the visible change is untaped and a subsequent seek can erase it. The look controls should prevent choices in this state, as the site's scrubbing controls do.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: look controls ignore the debugger's history guard
- confidence: sure

## The scrubber can lose its exact right endpoint as history advances
- where: site/src/live/examples/sequence.ts:96 (paint)
- scenario: Let the debugger play past the first run until the retained horizon is a fractional number of milliseconds into that run, then seek within the retained part and free the hold while the stage is paused. The slider's fractional minimum becomes the step base for the default one-millisecond step. End and a drag all the way right then select the highest step below 3200 when 3200 is off that lattice, so the slider cannot reach the advertised exact end.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fractional range minimum shifts the step lattice
- confidence: sure

## Stack controls can discard recorded choices while the debugger is rewound
- where: site/src/live/examples/stack-order.ts:379 (refresh)
- scenario: Play the demo, switch to multiply, then hold the transport in the panel and seek back to the overlay pair. Click screen. The handler constructs a new pair and calls keep even though history recording is suppressed behind the held tape's end. Keep truncates every retained interval to the current time and can release the future multiply pair altogether. Seeking forward can no longer restore that recorded multiply comparison.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replacement proceeds while the debugger suppresses recording
- confidence: sure

## The GPU comparison percentage stays stale as a paused scene settles
- where: site/src/live/examples/stack-order.ts:404 (due)
- scenario: On the WebGPU demo, pause on an overlay frame with visible differences and let the paused frame be painted. Switch window focus away. The loop animates the mixes' gain to zero without changing show.now, and the GPU views redraw until the highlight disappears. The percentage remains from the paused frame because the pair and recorded time both match, even when both views show only the ramp.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: count invalidation tracks time and pair but misses gain changes
- confidence: sure

## Files read

site/src/live/examples/light-board-looks.ts
site/src/live/examples/light-board.ts
site/src/live/examples/sequence.ts
site/src/live/examples/stack-order.ts

<!-- done: 5 findings, files read: 4 -->
