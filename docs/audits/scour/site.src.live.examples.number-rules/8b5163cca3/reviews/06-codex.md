## A historical large tile bypasses the focus fade
- where: site/src/live/examples/number-rules.ts:362 (start)
- scenario: View norm(2), let the clock advance, choose sum, and let the demo settle after losing focus. Seek back to the norm(2) selection with the panel while the demo is held. The thumbnail mix and sum mix received the zero gain, but the restored norm(2) mix retains its previous gain. The large tile can show fully weighted layers beside thumbnails at rest. The large mix should use the same current focus gain as the thumbnail mix regardless of the selection restored by the seek.
- evidence: read
- severity: medium
- fix: site/src/live/examples/number-rules.ts
- size: function
- cause: focus gain applied only to the currently displayed pick
- confidence: sure

## Number-rule tiles round the same scale color differently on CPU and WebGPU
- where: site/src/live/examples/number-rules.ts:162 (shadeWgsl)
- scenario: In the max tile, a cell covered by the disc reads 0.9. The palette position is 2.25, where the red interpolation is 160.5. The CPU rounds it to 161 and WGSL round uses ties-to-even, giving 160. The same value should use the same palette color in the legend and both renderers.
- evidence: read
- severity: low
- fix: site/src/live/examples/number-rules.ts
- size: line
- cause: different rounding rules at half-byte values
- confidence: sure

## Failed WebGPU setup leaves grids from earlier in setup allocated
- where: site/src/live/examples/number-rules.ts:291 (start)
- scenario: A browser acquires a WebGPU device but rejects a later thumbnail canvas context or throws while creating its pipeline. The grids created for earlier thumbnails already own configured contexts and buffers. Setup exits before assigning their cleanup or registering a stop callback, so the demo removes the markup but never destroys those grids.
- evidence: read
- severity: low
- fix: site/src/live/examples/number-rules.ts
- size: function
- cause: cleanup registered only after all grids are constructed
- confidence: sure

## Switching from Teal to Cycle can jump across hues during the fade
- where: site/src/live/examples/retheme.ts:168 (pick)
- scenario: Let Teal finish fading in, then select Cycle. Teal's hue is about 182 degrees and Cycle starts at 0 degrees, reaching Teal's antipode about 43 ms into the 700 ms fade. The role chooses the short arc again on each sample, so the interpolated hue jumps by about 22 degrees when the moving endpoint crosses the antipode. The transition should turn continuously.
- evidence: read
- severity: medium
- fix: site/src/live/examples/retheme.ts
- size: function
- cause: moving destination crosses the short-arc boundary during handoff
- confidence: sure

## Files read

site/src/live/examples/burst.ts
site/src/live/examples/number-rules.ts
site/src/live/examples/retheme.ts
site/src/live/examples/white-balance.ts

<!-- done: 4 findings, files read: 4 -->
