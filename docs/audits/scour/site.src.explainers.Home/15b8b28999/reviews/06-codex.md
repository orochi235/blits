## The Role comparison creates and changes a new mix on every drawn frame
- where: site/src/explainers/Role.tsx:108 (Role)
- scenario: Play the default handover → every draw creates a comparison mix, syncs it at zero, assigns both voice weights by hand, probes it and closes it. The comparison lamp moves on a new mix held at zero on every frame instead of using voices on the shared playback clock, so its motion cannot be paused or sought through the debug panel.
- evidence: read
- severity: medium
- fix: 
- size: design
- cause: live comparison evaluated as a static sample in draw
- confidence: sure

## The Role caption promises a flare or dip for a channel that produces neither
- where: site/src/explainers/Role.tsx:102 (Role)
- scenario: Select sum with the default gain of 0.06 → without the role, A contributes 0.06 × (1 − k) and B contributes 0.06 × k, so their total stays at 0.06. The plot says “the same either way” while the caption says the light flares or dips.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: caption assumes a nonlinear channel
- confidence: sure

## The Voice weight trace disagrees with the dots while the stage settles
- where: site/src/explainers/Voice.tsx:125 (Voice)
- scenario: Switch tabs with one or more dots high and return during the fade, or seek the stage's settle mix with the debug panel → the row uses the settled pose envelopes while the trace at the cursor still shows the original frame's weights. The trace is labeled as the weight per dot and should match the displayed dots at the cursor.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: trace reads raw history at the current frame
- confidence: sure

## The settled Role result leaves its own comparison plot
- where: site/src/explainers/Role.tsx:107 (Role)
- scenario: With the default mul channel and gain 0.06, switch away from a playing page while the handover is midway. The live pose settles toward the mul rest of 1, while the comparison stays at its original value and the plot bounds stay near the peak of the two handover curves, about 0.34. The live marker moves well above the plot while the two lamps no longer compare the same stage of the handover.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: only the active result is settled toward rest
- confidence: sure

## The Home ledger and swatch use different backdrops for partial tint
- where: site/src/explainers/Home.tsx:90 (Home)
- scenario: Blur the window during a colored phase and look at an intermediate settle frame. The ledger's hex composites the tint over black in OKLab, while the swatch draws the same tint at partial alpha over the stage background. Just before rest the ledger reports near black and the swatch approaches the panel color, then the swatch jumps to the soft foreground color when coverage reaches zero.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: inconsistent color compositing and zero-coverage fallback
- confidence: sure

## The Mix fade starts on the delivery frame instead of at the selected time
- where: site/src/explainers/Mix.tsx:184 (scene)
- scenario: Choose 6500 ms and play once. If the browser supplies the crossing frame at 6515 ms and the last frame at 8004 ms, the demo starts a 1500 ms fade at 6515 and stops before it finishes at 8015. Voices still read as fading at the end despite the selected time being intended to leave exactly one fade duration. Voice makes the same frame-dependent choice, so its graph's scheduled fade marker can precede the actual start.
- evidence: read
- severity: medium
- fix: site/src/explainers/Voice.tsx
- size: function
- cause: scheduled events stamp fades with the current frame time
- confidence: sure

## Files read

site/src/explainers/Home.tsx
site/src/explainers/Mix.tsx
site/src/explainers/Role.tsx
site/src/explainers/Signal.tsx
site/src/explainers/Voice.tsx
site/src/explainers/hues.ts

<!-- done: 6 findings, files read: 6 -->
