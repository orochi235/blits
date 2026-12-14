## Particle clicks can be blocked by bursts from an abandoned timeline
- where: site/src/live/examples/burst.ts:93 (demo click handler)
- scenario: Make 31 clicks, seek back to before those clicks in the panel, and click again. That cue branches the tape. The abandoned clicks still occupy 31 entries in bursts, so the next click is ignored even though only one click burst survives on the new branch. They continue to count until the new timeline passes their old timestamps plus the retention interval.
- evidence: read
- severity: medium
- size: function
- cause: the admission cap counts retained records without checking their branch
- confidence: sure

## Hover glow's debug history reuses the present pointer input
- where: site/src/live/examples/glow.ts:48 (demo setup)
- scenario: Hover one card until it rises, move to another, then seek in the panel to before the move. The mix has a tape but it does not record reads of the hover signal. On a read back, the lag can use the card currently in hovered instead of the input from the sought frame, so the panel cannot reliably recover the old pose.
- evidence: read
- severity: medium
- size: line
- cause: input recording is disabled for the mix's external hover signal
- confidence: likely

## The ink comparison starts partway through its loop when opened late
- where: site/src/live/examples/inks.ts:61 (demo setup)
- scenario: Open the demo 2 seconds after the document timeline began. Its two 4-second looping voices are cued before the first sync, so their origin is 0 and the first draw lands near their blue peak instead of the opening red swatches. Opening the same demo at a different page age changes its starting pose.
- evidence: read
- severity: low
- size: line
- cause: the voices are cued before the mix has a current frame time
- confidence: sure

## Re-enabling Disabled midway through the fade can leave chroma unchanged until the old fade ends
- where: site/src/live/examples/retheme.ts:174 (Disabled button click handler)
- scenario: Let Disabled settle, turn it off, then turn it back on halfway through the 500 ms fade. The old mute has 0.5 weight and keeps fading at the same speed that the new mute gains weight. The two mute contributions cancel each other's change for the next 250 ms, so the swatches hold their chroma before they start fading toward gray again.
- evidence: read
- severity: low
- size: function
- cause: interrupted mute fades are not handed off together
- confidence: likely

## An interrupted sequence drag can leave playback paused
- where: site/src/live/examples/sequence.ts:94 (scrub release handler)
- scenario: Drag the range control on a touch browser and have the browser cancel the pointer gesture after an input event, without committing a change event. The input handler set held to true and the change handler is the only way to clear it. Subsequent frames keep drawing the same pose until another scrub is committed.
- evidence: read
- severity: medium
- size: function
- cause: scrub release only handles change, omitting pointercancel
- confidence: likely

## Seeking across a wipe mode change throws on WebGPU
- where: site/src/live/examples/threshold-wipe.ts:255 (choose)
- scenario: On WebGPU, switch from hardMix to linearLight, then seek to a frame before the switch in the panel. The transport restores the old mix and restore calls regrid for it. The old mix's close already deleted its GPU side, so gpuOf throws and the sought frame does not render.
- evidence: read
- severity: high
- size: design
- cause: mode changes close GPU resources for mixes that history can restore
- confidence: sure

## The panel lists a different wipe mix from the one being rendered after a seek
- where: site/src/live/examples/threshold-wipe.ts:219 (restore)
- scenario: In CPU mode, switch to linearLight and use the panel to seek back to hardMix. The canvas and mode button show hardMix, but restore does not register that mix again after choose closed its panel entry. The remaining entry is for the later linearLight mix, so panel inspection does not follow the visible sweep.
- evidence: read
- severity: medium
- size: design
- cause: panel registration follows the last click rather than the restored mix
- confidence: sure

## A WebGPU setup failure leaves the wipe with enabled controls and no render loop
- where: site/src/live/examples/threshold-wipe.ts:167 (device promise callback)
- scenario: A browser returns a GPU device but refuses a WebGPU context for this canvas. gpuGrid dereferences the missing context during choose, after controls were enabled and a mix was registered. The promise rejects outside demo's synchronous error handler, and setup never installs its grid and mix teardown. The controls stay on a blank canvas and the registered mix is left behind.
- evidence: read
- severity: medium
- size: function
- cause: asynchronous setup has no failure cleanup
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

<!-- done: 8 findings, files read: 8 -->
