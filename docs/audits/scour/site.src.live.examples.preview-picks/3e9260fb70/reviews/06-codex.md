## Changing a pick while paused erases picks still reachable by frame
- where: site/src/live/examples/preview-picks.ts:44 (keep)
- scenario: Pause Blend modes, let a frame show Screen, then pick Multiply without resuming. Both picks have the same mix time. Seeking to Screen's recorded frame can restore its transport membership, but the picker already removed its entry and closed its debug registration. The selected button and large view cannot return to Screen.
- evidence: read
- severity: medium
- fix: site/src/live/examples/preview-picks.ts
- size: design
- cause: retention keyed only by mix time
- confidence: sure

## Editing a pick behind the debugger's live edge loses choices the tape can still restore
- where: site/src/live/examples/preview-picks.ts:41 (keep)
- scenario: In the panel, hold Blend modes and seek back from a later choice, then click another thumbnail. While the hold is behind recorded calls, the engine leaves the future tape in place. The picker nevertheless truncates all later entries and closes them. Seeking forward to the recorded later choice can leave the preview on the wrong option.
- evidence: read
- severity: medium
- fix: site/src/live/examples/preview-picks.ts, site/src/live/examples/blend-modes.ts, site/src/live/examples/hit-flash.ts, site/src/live/examples/threshold-wipe.ts
- size: design
- cause: assumes a pick change always truncates the tape
- confidence: sure

## Divide and Linear Burn can show different crossings without the ordered label
- where: site/src/live/examples/blend-modes.ts:89 (label)
- scenario: Scrub the disc into the right half of the ramp and compare corresponding crossing pixels where the disc has partial coverage and the orange band is solid. Divide can saturate a component when it applies blue before interpolating by the disc's coverage. Applying orange before that interpolation changes the result. Linear Burn similarly clamps some blue components to black before interpolating, so subtracting the orange contribution before or after that interpolation changes the result. Neither mode gets the ordered label that explains the difference.
- evidence: read
- severity: low
- fix: site/src/live/examples/blend-modes.ts
- size: line
- cause: order classification overlooks antialiased coverage
- confidence: likely

## Blend mode controls accept clicks before they can change the view
- where: site/src/live/examples/blend-modes.ts:250 (gpuDemo setup)
- scenario: Click a thumbnail while the browser is still acquiring a WebGPU device. The enabled button has no click handler until start runs, and the view subsequently opens on Overlay regardless of the click. The range input is also enabled early, but its value is overwritten by the first paint.
- evidence: read
- severity: low
- fix: site/src/live/examples/blend-modes.ts
- size: function
- cause: enabled controls precede input registration
- confidence: sure

## Hit Flash buttons silently ignore input during device startup
- where: site/src/live/examples/hit-flash.ts:149 (gpuDemo setup)
- scenario: While WebGPU initialization is pending, click the Color Dodge button or Auto. The button is enabled and accepts focus and clicks, but its handler is installed only after initialization. The demo still starts on Difference with Auto on.
- evidence: read
- severity: low
- fix: site/src/live/examples/hit-flash.ts
- size: function
- cause: enabled controls precede input registration
- confidence: sure

## A restored pick can stay invisible after the focus settle
- where: site/src/live/examples/threshold-wipe.ts:239 (start)
- scenario: Make two choices, then let the second settle to zero gain on blur. Switch the displayed history to the first choice during the fade back in and let that fade finish. Seek forward to the second choice. Its button state returns but the wipe still shows only the base map, since gain is outside the tape and the fade back in touched only the mix active at the time. Blend Modes and Hit Flash use the same current-pick-only settle list, so they can also restore a mix at stale gain.
- evidence: read
- severity: medium
- fix: site/src/live/examples/preview-picks.ts, site/src/live/examples/blend-modes.ts, site/src/live/examples/hit-flash.ts
- size: design
- cause: restored mixes carry stale host gain
- confidence: sure

## Files read

site/src/live/examples/blend-modes.ts
site/src/live/examples/hit-flash.ts
site/src/live/examples/preview-picks.ts
site/src/live/examples/threshold-wipe.ts

<!-- done: 6 findings, files read: 4 -->
