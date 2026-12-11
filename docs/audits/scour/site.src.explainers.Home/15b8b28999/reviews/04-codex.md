## Home cannot keep the logo in step when scrubbing before a logo rebuild
- where: site/src/explainers/Home.tsx:68 (scene.attach)
- scenario: Play Home for several seconds, switch the OS light/dark theme, then scrub Home to the start. The theme change destroys the logo mix and cues a fresh hue voice at the current shared transport time. Home still has its original Tint voice on the tape. The earlier part of the transport has no cue for the new logo hue voice, so scrubbing there no longer makes the logo follow Tint as the home page promises.
- evidence: read
- severity: medium
- fix: site/src/explainers/hues.ts, site/src/live/logo.ts
- size: design
- cause: copying the phase into a replacement cue whose lifetime starts mid-score
- confidence: likely

## The color ledger and swatch composite partial Tint over different backgrounds
- where: site/src/explainers/Home.tsx:92 (Home)
- scenario: Blur the window during playback so the explainer settles. With Tint partially faded, the ledger hex composites the tint over black, while the swatch uses CSS alpha over the stage background. On the light theme a fading color darkens in the ledger while it approaches the light background on the stage.
- evidence: read
- severity: low
- fix:
- size: function
- cause: different compositing backgrounds for the same color value
- confidence: sure

## The Voice graph shows full weight while its dots settle to rest
- where: site/src/explainers/Voice.tsx:125 (Voice draw)
- scenario: Blur the window while the first dot is at full envelope. The held pose settles to zero and the dot becomes dim, but the graph at the playhead still ends at full weight. It should show the current displayed weight at the cursor while preserving the earlier history.
- evidence: read
- severity: low
- fix:
- size: line
- cause: trace uses unscaled history for its current sample
- confidence: sure

## Configured fades start at the frame that crosses the marker
- where: site/src/explainers/Mix.tsx:184 (scene.events)
- scenario: Set “Mute at” to 6.5 seconds and play on a display whose next frame arrives at 6.52 seconds. The fade is anchored at that frame and runs until 8.02 seconds, past the 8-second run. Scrubbing directly to End samples the exact event time and finishes the fade by End instead. The same mismatch makes Voice's live fade start to the right of its dashed marker.
- evidence: read
- severity: medium
- fix: site/src/explainers/Voice.tsx
- size: function
- cause: scheduled event uses the accepting frame's time as its fade anchor
- confidence: sure

## Role compares a settled live pose with an unsettled alternative
- where: site/src/explainers/Role.tsx:108 (Role draw)
- scenario: Select Sum, leave the default gain of 0.06, and blur the window midway through the handover. The selected result settles toward zero while the alternative stays at 0.06, so the two lamps and markers report different gain for the same weights even as the plot says “the same either way.” Both results should use the same settle factor.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: only the live pose goes through the explainer's settle transform
- confidence: sure

## Role's stage annotations overlap the plot on a narrow phone
- where: site/src/explainers/Role.tsx:137 (Role draw)
- scenario: On a 320-pixel-wide viewport, the page padding leaves roughly 288 pixels for the stage. The “each writes” baseline is near y=86, while the plot starts at y=84 and x=56. That label spans the plot's left border, and the top output-lamp labels have baselines around y=9, clipping the tops of glyphs. The labels need enough space within the canvas and above the plot.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed text offsets inside a proportional stage with no minimum height
- confidence: sure

## Role's caption promises a flare or dip for Sum
- where: site/src/explainers/Role.tsx:102 (Role)
- scenario: Choose Sum at the default gain of 0.06. Independent voices contribute 0.06 × (1 − k) and 0.06 × k, so the gain stays at 0.06 throughout the handover. The graph correctly labels the curves “the same either way,” but the caption still tells the reader to expect a flare or dip.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unconditional description of channel-dependent behavior
- confidence: sure

## Files read
site/src/explainers/Home.tsx
site/src/explainers/Mix.tsx
site/src/explainers/Role.tsx
site/src/explainers/Signal.tsx
site/src/explainers/Voice.tsx
site/src/explainers/hues.ts
<!-- done: 7 findings, files read: 6 -->
