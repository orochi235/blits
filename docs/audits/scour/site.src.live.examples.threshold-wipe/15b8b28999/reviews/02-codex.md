## Sequence rebases the frame timestamp through a demo-owned epoch
- where: site/src/live/examples/sequence.ts:94 (frame callback)
- scenario: Mount the example after the page has been open → sequence records timestamps relative to its private first-frame value and resets that epoch when rebuilding the mix. CLAUDE.md requires demos to pass the frame's `now` directly to `sync` and use the library clock for timing.
- evidence: read
- severity: low
- fix:
- size: function
- cause: private frame epoch
- confidence: sure

## Threshold wipe's scrubber jumps from its right endpoint to its left endpoint
- where: site/src/live/examples/threshold-wipe.ts:235 (frame callback)
- scenario: Drag the scrubber all the way right or press End → the input seeks to 6000 ms, but the next frame writes `place()` back into the input and its modulo-period conversion reports 0. The thumb jumps to the opposite end while paused, even though the user just selected the right endpoint.
- evidence: read
- severity: medium
- fix: site/src/live/play.ts
- size: function
- cause: inclusive slider maximum with modulo readback
- confidence: sure

## Changing threshold-wipe mode leaves the previous mix running
- where: site/src/live/examples/threshold-wipe.ts:190 (choose)
- scenario: Switch modes repeatedly → each replacement adds a mix to the same transport, and every old sweep stays on that transport with its 12,800 subjects. `close()` only unregisters a mix from the debug panel. Subsequent syncs still process the old mixes, and memory and frame work grow with the number of mode changes.
- evidence: read
- severity: high
- fix:
- size: function
- cause: debug unregistration used as transport removal
- confidence: sure

## Rewinding across a threshold-wipe mode change shows the wrong mix
- where: site/src/live/examples/threshold-wipe.ts:198 (choose)
- scenario: Let Hard Mix play, switch to Vivid Light, then use the panel to seek to before the switch → the renderer still probes the Vivid Light mix and the slider still reads its sweep handle. The cue on that mix is from the future and can be absent at the restored time, while the earlier Hard Mix sweep is never selected for drawing.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: render selection lives outside transport history
- confidence: sure

## Hover glow can oscillate under a stationary pointer
- where: site/src/live/examples/glow.ts:53 (frame callback)
- scenario: Park a mouse within the bottom eight pixels of an unraised card → the card lifts its own hit target away, so the row's pointer handler clears the hover. As the card settles, it moves under the pointer again and lifts. The card should stay raised while the pointer remains over its original hit area.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: animated card is its own hover target
- confidence: likely

## Reveal stops scheduling passes after a rewind branches its history
- where: site/src/live/examples/reveal.ts:59 (play)
- scenario: Let the first pass finish and cue its successor. Rewind into the first pass, release the debugger hold, then blur the window while that pass is still live. The focus fade records a call and cuts the future cue from the tape. Rewinding reopened the first pass's `played` promise, but its one-time callback was attached to the old promise. On returning and finishing the pass again, no successor is cued.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: one-shot continuation outside the rewindable score
- confidence: likely

## Rapid loop switches fade the dots toward transparent
- where: site/src/live/examples/crossfade.ts:78 (switch click handler)
- scenario: Switch to pulse, then switch back before the 1.2 s handoff completes → the first wave keeps its existing fade, the still-rising pulse fades from its partial weight, and the replacement wave starts a full-length fade from zero. The role weights sum below one during the handoff, so the dot backgrounds lose opacity instead of staying fully colored through the crossfade.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: independent envelopes lose total role weight on interruption
- confidence: sure

## Rapid brand changes briefly bring back the original indigo theme
- where: site/src/live/examples/retheme.ts:143 (pick)
- scenario: Pick Teal, let that handoff settle, then choose Coral and choose Plum partway through. The outgoing Teal fade keeps running while Coral begins to fade from a partial weight and Plum starts at zero. The brand role's total coverage dips below one, so the original indigo token colors bleed through the transition.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: independent envelopes lose total role weight on interruption
- confidence: sure

## Retheme treats constant OKLab lightness as constant text contrast
- where: site/src/live/examples/retheme.ts:16 (THEME comment)
- scenario: Cycle the Publish button's background hue under its white label → the mapped colors hold OKLab lightness approximately steady, but their relative luminance varies with hue. The actual label-to-background contrast ratio changes even when the lightness readout is steady.
- evidence: read
- severity: low
- fix: site/src/pages/examples/retheme.mdx, site/src/pages/examples/index.mdx
- size: line
- cause: OKLab lightness used as a proxy for contrast ratio
- confidence: sure

## The wipe accepts slider input before the sweep can handle it
- where: site/src/live/examples/threshold-wipe.ts:117 (demo setup)
- scenario: Drag the visible slider while the WebGPU adapter or device request is pending → the thumb moves before any scrub listener or sweep exists. When setup finishes, it replaces the selected position with the running sweep's phase. A slider presented as ready should apply the selected phase.
- evidence: read
- severity: low
- fix:
- size: function
- cause: controls enabled before asynchronous setup
- confidence: sure

## Files read

site/src/live/examples/burst.ts
site/src/live/examples/crossfade.ts
site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/retheme.ts
site/src/live/examples/reveal.ts
site/src/live/examples/sequence.ts
site/src/live/examples/threshold-wipe.ts

<!-- done: 10 findings, files read: 8 -->
