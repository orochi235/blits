## Paused replacements discard picks still reachable by frame
- where: site/src/live/examples/preview-picks.ts:44 (keep)
- scenario: Pause Blend modes, pick Screen, let a frame be drawn, then pick Overlay at the same mix time. Seek the shared transport to the saved Screen frame by frame number. The transport can restore Screen's mix, but the helper has already closed it and removed its display entry, so the caption and large canvas can stay on Overlay.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: reachability keyed only by mix time
- confidence: sure

## A replacement that fails to display can skip closing discarded mixes
- where: site/src/live/examples/preview-picks.ts:47 (keep)
- scenario: Change mode while paused in a WebGPU demo and let the replacement grid creation throw synchronously. The discarded same-time pick has already been removed from kept and display throws before release runs, so even closing the helper afterward misses the discarded mix.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fallible display before releasing removed entries
- confidence: sure

## Changing a pick behind a debugger hold closes future picks the tape still has
- where: site/src/live/examples/preview-picks.ts:41 (keep)
- scenario: Turn Auto off in Hit flash, choose Color dodge after Difference has played, then hold and seek back to before the change. Click Luminosity while still held behind the recorded change. The debugger deliberately leaves the tape's future in place, but keep shortens Color dodge's interval to before it began and closes it. Seeking forward can restore the recorded Color dodge mix without restoring the matching pick and button.
- evidence: read
- severity: medium
- fix: site/src/live/examples/hit-flash.ts, site/src/live/examples/blend-modes.ts, site/src/live/examples/threshold-wipe.ts
- size: design
- cause: unconditional history truncation on a pick change
- confidence: sure

## Restored picks can keep a gain written during an old focus transition
- where: site/src/live/examples/preview-picks.ts:22 (display)
- scenario: Blur the Threshold wipe window until the current mix settles, refocus and immediately choose a new map before the 400 ms gain rise finishes. After the rise, seek to the old map. The old mix stopped receiving gain writes when it was replaced and retains its partial or zero gain, so its wipe draws dimmed or disappears instead of using the current focus gain.
- evidence: read
- severity: medium
- fix: site/src/live/settle.ts, site/src/live/loop.ts
- size: design
- cause: host gain follows only the currently displayed mix during the ramp
- confidence: sure

## Several blend choices show different crossings without the ordered label
- where: site/src/live/examples/blend-modes.ts:89 (ORDERED)
- scenario: Pick “no mode” and scrub the disc across the bands. The opaque top band covers the disc at one crossing and the disc covers the bottom band at the other, although the page says unmarked modes have matching crossings. Divide and linear burn also omit the label even though their clamped blend operations produce different results when the partially covered disc edge is applied before versus after the solid band.
- evidence: read
- severity: low
- fix:
- size: line
- cause: incomplete crossing-order classification
- confidence: sure

## Blend modes can lose its startup views before registering their cleanup
- where: site/src/live/examples/blend-modes.ts:359 (start)
- scenario: The GPU thumbnail grids are created, then constructing the initial large Overlay grid throws. The demo invokes its registered teardown, but the callback that destroys the thumbnail buffers and closes the large pick is registered after choose, so those resources miss explicit cleanup. A failure partway through the thumbnail map at line 302 also bypasses cleanup for the grids already constructed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: cleanup registered after fallible GPU setup
- confidence: sure

## Hit flash can leave the initial mix registered after startup fails
- where: site/src/live/examples/hit-flash.ts:242 (start)
- scenario: The initial Difference mix is created and registered for the debugger, then its WebGPU grid construction throws. The startup failure runs the demo's cleanup before the picks.close callback has been registered, so the initial mix misses teardown and can stay listed until collection.
- evidence: read
- severity: low
- fix:
- size: line
- cause: cleanup registered after the initial choice
- confidence: sure

## Blend and hit controls accept clicks before their handlers exist
- where: site/src/live/examples/blend-modes.ts:224 (gpuDemo setup)
- scenario: While the WebGPU device request is pending, click a blend thumbnail or drag the sweep slider. The controls are enabled and the slider can move, but their handlers are only installed in start. When the device arrives, the large view selects Overlay and the slider is overwritten. Hit flash has the same gap for its mode, Auto, and Double hit buttons.
- evidence: read
- severity: low
- fix: site/src/live/examples/hit-flash.ts
- size: function
- cause: controls enabled before asynchronous initialization
- confidence: sure

## Files read

site/src/live/examples/blend-modes.ts
site/src/live/examples/hit-flash.ts
site/src/live/examples/preview-picks.ts
site/src/live/examples/threshold-wipe.ts

<!-- done: 8 findings, files read: 4 -->
