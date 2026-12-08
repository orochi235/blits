## The blend-mode scrubber jumps from the right endpoint to the left
- where: site/src/live/examples/blend-modes.ts:229 (demo setup)
- scenario: Focus the sweep slider and press End, or drag it all the way right → the voice seeks to 5000 ms, then the next frame displays 0 because the readback takes elapsed modulo 5000. The disc is in the same pose at both ends, but the slider should retain the selected endpoint or exclude the duplicated endpoint.
- evidence: read
- severity: low
- fix: site/src/live/play.ts
- size: function
- cause: inclusive slider endpoint with modulo readback
- confidence: sure

## Several blend modes are missing the ordered label where the crossings visibly differ
- where: site/src/live/examples/blend-modes.ts:86 (ORDERED)
- scenario: Select divide while the blue disc overlaps the orange bands over the middle of the ramp → orange over blue and blue over orange can saturate at different steps and give different colors, but the caption omits the ordered label. Color dodge, color burn, subtract and linear burn also change with the order in the feathered crossings. The label should identify modes whose rendered crossings depend on layer order.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: incomplete crossing-order table
- confidence: sure

## The number-rule scrubber jumps from the right endpoint to the left
- where: site/src/live/examples/number-rules.ts:229 (demo setup)
- scenario: Press End on the sweep slider → it seeks both disc voices to 5000 ms, then the next frame displays 0 because the readback takes elapsed modulo 5000. The slider should retain the selected endpoint or exclude the duplicated endpoint.
- evidence: read
- severity: low
- fix: site/src/live/play.ts
- size: function
- cause: inclusive slider endpoint with modulo readback
- confidence: sure

## Replacing the large blend preview leaves each old mix running
- where: site/src/live/examples/blend-modes.ts:330 (choose)
- scenario: Click thumbnails repeatedly, including the already selected one → close removes the old preview from the panel and releases its GPU side, but leaves it in the transport's members with its looping voice and large subject set. Each pick grows the live member list and adds work to sync. Replacing a preview should retire its transport membership.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: debug unregistration used as transport detachment
- confidence: sure

## Replacing the large number preview leaves each old mix running
- where: site/src/live/examples/number-rules.ts:327 (choose)
- scenario: Switch rules repeatedly → each new preview joins the transport, and close leaves each old preview in its member list with live voices and the large grid's subject bindings. Sync keeps servicing the accumulating previews. Only the current preview should remain active.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: debug unregistration used as transport detachment
- confidence: sure

## Seeking before the latest blend-mode pick blanks the large preview
- where: site/src/live/examples/blend-modes.ts:331 (choose)
- scenario: Switch from Overlay to Multiply after a few seconds, then seek the shared transport back to a frame before the switch in the debug panel → history parks the new preview's voices because they did not exist then. The UI still points at the new mix, so the large canvas shows only its base ramp while the thumbnails show the historical sweep. The large canvas should show a historical rendering for the selected mode or restore the selection and preview together.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: selection outlives its re-created voices on rewind
- confidence: sure

## Seeking before the latest number-rule pick empties the large preview
- where: site/src/live/examples/number-rules.ts:328 (choose)
- scenario: Switch from norm(2) to Last after a few seconds, then seek the shared transport back through the switch in the debug panel → history parks the Last preview's voices, but the selected preview still probes that mix and shows the uniform no-contribution color. Its thumbnail continues to show the historical layers. The large canvas should still have voices for the frame it displays or restore the selection and preview together.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: selection outlives its re-created voices on rewind
- confidence: sure

## The CPU white-balance preview rounds away color before applying the inverse
- where: site/src/live/examples/white-balance.ts:231 (draw)
- scenario: At the warm end of the drift, with both weights at 1, the mug's blue byte of 176 is multiplied by the light's blue component of 107 and rounded to 71. Dividing that rounded intermediate recovers 175. The GPU path passes the unrounded linear color into the correction, recovering 176. The CPU preview and its gray-card readout should use the same intermediate precision as the GPU preview.
- evidence: read
- severity: low
- fix:
- size: function
- cause: intermediate sRGB byte conversion
- confidence: sure

## The white-balance sliders keep stale weights after a panel seek
- where: site/src/live/examples/white-balance.ts:167 (weigh)
- scenario: Change cast weight to 0.2, then seek with the debug panel to a frame where it was 1 → the mix restores weight 1 but the slider still displays 0.2. Moving only the Correction weight slider then silently overwrites the restored cast weight with 0.2, because both listeners write both fields. The controls should display the restored weights and edit only the intended voice.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: DOM values neither follow history nor update independently
- confidence: sure

## Files read

site/src/live/examples/blend-modes.ts
site/src/live/examples/number-rules.ts
site/src/live/examples/white-balance.ts

<!-- done: 9 findings, files read: 3 -->
