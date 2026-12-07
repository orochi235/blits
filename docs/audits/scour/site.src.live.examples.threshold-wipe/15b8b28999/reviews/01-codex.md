## Sequence maintains a separate frame-time origin
- where: site/src/live/examples/sequence.ts:86 (demo frame callback)
- scenario: On initialization or a history reset, the demo saves a browser timestamp and subtracts it from subsequent frames before syncing the mix. CLAUDE.md requires passing the frame's timestamp directly to the mix and using the mix as the only clock.
- evidence: read
- severity: low
- size: function
- cause: local frame-time origin
- confidence: sure

## The sequence slider can seek before retained history and throw
- where: site/src/live/examples/sequence.ts:77 (scrub input handler)
- scenario: While the panel holds the sequence near the end, drag its own slider to 0. The panel queues that seek until it releases the hold. Let the panel clock run past 4200 ms before release. The restart closes the mix and releases the hold, which runs the queued seek after 0 has expired and surfaces an error.
- evidence: read
- severity: medium
- size: function
- cause: slider bounds ignore the history horizon
- confidence: sure

## Burst accepts an unbounded queue of clicks while the debug clock is paused
- where: site/src/live/examples/burst.ts:88 (canvas click handler)
- scenario: Pause the mix in the debug panel and click the canvas repeatedly. Each click retains a new voice and 40 new sparks at the same mix time. Neither the voices nor the drawing set can age out while time stands still, and every retained visible burst adds work to the draw loop.
- evidence: read
- severity: low
- size: function
- cause: all click bursts are admitted while expiry depends on mix time
- confidence: sure

## A hovering card moves its own hit target away from the pointer
- where: site/src/live/examples/glow.ts:53 (demo frame callback)
- scenario: Move the pointer just inside a card's bottom edge and leave it there. The card translates upward until it leaves the pointer. The resulting boundary event targets the row, clearing the hover and lowering the card back into the pointer. The card can repeatedly lift and settle under a stationary pointer.
- evidence: read
- severity: medium
- size: function
- cause: animated element doubles as its own hover target
- confidence: likely

## The reveal stops repeating when a pass is retired before coast
- where: site/src/live/examples/reveal.ts:59 (play)
- scenario: Blur early in a pass and miss the last frame before the focus-settle fade expires, for example during a main-thread stall. If the next tick retires the voice before its last letter completes, played resolves false. The callback still creates a successor anchored to the retired voice's coast, a mark that can no longer resolve, so the reveal stays blank.
- evidence: read
- severity: medium
- size: function
- cause: an interrupted pass is treated as a completed pass
- confidence: sure

## The reveal does not rearm a replayed pass after a seek
- where: site/src/live/examples/reveal.ts:59 (play)
- scenario: Let the second pass start, seek back to the middle of the first, release the debugger hold, then blur before the first pass coasts again. The blur fade branches the tape and removes the recorded second cue. The first voice's original played promise has already resolved, and its replacement has no subscriber to schedule another pass.
- evidence: read
- severity: medium
- size: design
- cause: pass scheduling subscribes only to the initial completion promise
- confidence: sure

## The reveal can finish before a delayed first frame observes its letters
- where: site/src/live/examples/reveal.ts:48 (play)
- scenario: Delay the first animation frame more than 600 ms after setup. The voice has no explicit subjects, so sync can settle played before probing has discovered any letter's stagger. The first pass finishes at the unstaggered end instead of accounting for all of the letters' delays.
- evidence: read
- severity: low
- size: line
- cause: stagger membership is inferred lazily for a finite pass
- confidence: sure

## Switching wipe modes leaves every previous mix running
- where: site/src/live/examples/threshold-wipe.ts:190 (choose)
- scenario: Click among the mode buttons repeatedly. close only unregisters the old mix from the debug panel. The shared transport retains every old mix, each with its looping voice and cell data, and continues syncing those mixes on every frame. Resource use grows with every switch, including during a pause when history cannot age out.
- evidence: read
- severity: medium
- size: function
- cause: closing a mix is treated as dropping it from the transport
- confidence: sure

## Seeking before a wipe mode change leaves the canvas on the newest mode
- where: site/src/live/examples/threshold-wipe.ts:188 (choose)
- scenario: Play in hardMix, switch to linearLight, and seek in the debug panel to a time before the switch. History restores the old voice on the old mix, but the canvas and slider still read only the latest mix and sweep. The latest cue is absent at the earlier time, so the view can show the bare map instead of the historical hardMix wipe.
- evidence: read
- severity: medium
- size: design
- cause: renderer and controls point to the most recently constructed mix outside history
- confidence: sure

## The wipe slider jumps to the opposite end when scrubbed to maximum
- where: site/src/live/examples/threshold-wipe.ts:235 (demo frame callback)
- scenario: Press End on the time slider or drag it fully right. The input seeks to 6000, but the next frame writes 0 into the slider because place wraps elapsed modulo 6000. The phase is equivalent, but the paused slider jumps back to the left and the next arrow-key movement starts from the wrong boundary.
- evidence: read
- severity: low
- fix: site/src/live/play.ts
- size: function
- cause: the closed slider interval is displayed as a half-open cycle
- confidence: sure

## Wipe setup throws if a CPU canvas context is unavailable
- where: site/src/live/examples/threshold-wipe.ts:213 (start)
- scenario: With WebGPU unavailable and the browser unable to allocate a 2D context, getContext returns null. The next line dereferences it in the device promise callback. The mix is already registered, and its teardown callback has yet to be registered.
- evidence: read
- severity: low
- size: function
- cause: nullable context is cast to a successful allocation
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

<!-- done: 11 findings, files read: 8 -->
