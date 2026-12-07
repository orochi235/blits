## Changing Pulse or Wave disconnects the logo from Tint
- where: site/src/explainers/Home.tsx:77 (scene.attach)
- scenario: With Tint enabled, toggle Pulse or Wave. The replacement Player installs its logo callback during render, then the outgoing Player's effect cleanup clears that callback. The logo resumes its own hue pass and stops following the swatches when the explainer pauses or scrubs.
- evidence: read
- severity: medium
- fix: site/src/explainers/hues.ts
- size: function
- cause: unconditional cleanup of a shared callback whose owner has changed
- confidence: sure

## The logo ignores changes to Tint's own playhead
- where: site/src/explainers/Home.tsx:76 (scene.attach)
- scenario: With the debug panel open, pause or seek the Tint voice while leaving the mix running. The swatches follow that voice's playhead, but the logo uses the starting offset plus the mix timestamp and keeps advancing on the original schedule.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/scene.ts, site/src/explainers/kit/player.ts
- size: function
- cause: steering from the mix timestamp instead of the Tint handle
- confidence: sure

## The Role explainer creates unnamed mixes for its curves
- where: site/src/explainers/Role.tsx:46 (curve)
- scenario: Open the Role explainer or change its gain or channel. Curve generation creates a mix for each sample without passing a name, despite CLAUDE.md requiring every explainer mix to be named for the panel.
- evidence: read
- severity: low
- fix: site/src/explainers/Role.tsx
- size: line
- cause: mix construction omits the name option
- confidence: sure

## Signal's threshold guides and traces use different vertical scales
- where: site/src/explainers/Signal.tsx:76 (Signal draw)
- scenario: Set the Gate on threshold to 0.90 and select Steps. A 0.90 input plateau should meet the matching threshold line, but the guide uses a 0 to 1 scale and the trace uses -0.05 to 1.05. The plateau is drawn below the guide even as the gate switches on.
- evidence: read
- severity: medium
- fix: site/src/explainers/Signal.tsx
- size: line
- cause: inconsistent plot bounds
- confidence: sure

## Inverting the gate thresholds silently removes the off threshold
- where: site/src/explainers/Signal.tsx:49 (scene)
- scenario: Set Gate on at to 0.40 and Gate off at to 0.60 with Steps selected. A descending input of 0.50 stays on even though it has crossed the displayed off threshold. The controls accept an inverted band, and gate checks the on comparison first throughout the overlap.
- evidence: read
- severity: medium
- fix: site/src/explainers/Signal.tsx
- size: function
- cause: independently editable thresholds permit an inverted band
- confidence: sure

## Signal's lamps can show an older sample after a debugger move
- where: site/src/explainers/Signal.tsx:107 (Signal draw)
- scenario: Pause the explainer and use the debugger to advance the mix beyond the recorded frames. Player follows the mix and probes fresh poses without appending a history sample. Signal reads the old tail instead of showing current poses. The same history lookup keeps Slewed and Gated lit when focus loss settles the drawn poses to rest.
- evidence: read
- severity: medium
- fix: site/src/explainers/Signal.tsx
- size: function
- cause: using history as the source of live lamp readings
- confidence: sure

## Rebuilding Home advances Tint by the current timeline position a second time
- where: site/src/explainers/Home.tsx:66 (scene)
- scenario: Pause Home halfway through its run, then toggle Pulse while Tint stays enabled. The new scene takes the logo's current hue position as its Tint start, then Explainer plays the replacement Player to the retained halfway position. The swatches jump roughly another half cycle even though their timeline did not move.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx
- size: function
- cause: using the current hue as the new timeline origin
- confidence: sure

## Home clips its Subject label in narrow viewports
- where: site/src/explainers/Home.tsx:124 (Home draw)
- scenario: At a roughly 288 px stage width on a 320 px phone, the 104 px canvas draws the label baseline at about y=101. At 260 px of stage width, the baseline is about y=93 on a 94 px canvas, clipping the descender. Narrower stages push the baseline outside the canvas. The label needs room below the baseline.
- evidence: read
- severity: low
- fix: site/src/explainers/Home.tsx
- size: line
- cause: fixed label offset below a proportional baseline
- confidence: sure

## Mix pips for neighboring subjects overlap on phones
- where: site/src/explainers/Mix.tsx:239 (Mix draw)
- scenario: At a 288 px stage width, adjacent lamp centers are about 21 px apart. The rightmost pip of subject 2 and the leftmost pip of subject 3 are offset 14 px each toward one another, crossing in horizontal order. Other nearby pips can overlap as their radii grow. The rows no longer reliably show which voices reach each lamp.
- evidence: read
- severity: medium
- fix: site/src/explainers/Mix.tsx
- size: function
- cause: fixed pip offsets and radii inside responsive columns
- confidence: sure

## Late mute settings cannot finish the fade during Mix's run
- where: site/src/explainers/Mix.tsx:175 (scene.events)
- scenario: Set Mute at to 7.9 s. The demo ends or reverses at 8 s, only about 100 ms into the 1.5 s mute fade. The voices remain live for the whole run despite the selected finite mute time and the caption saying they will leave together.
- evidence: read
- severity: low
- fix: site/src/explainers/Mix.tsx
- size: function
- cause: the mute control permits starts later than the run can complete
- confidence: sure

## The Role plot labels distinct gains as the same
- where: site/src/explainers/Role.tsx:201 (Role draw)
- scenario: Select mul and set gain to 0.80. At halfway the single role gives 0.800 and the pile gives 0.810, as the lamps can display. The plot labels them “the same either way” because their points are within 14 pixels, even at the maximum stage height.
- evidence: read
- severity: medium
- fix: site/src/explainers/Role.tsx
- size: function
- cause: using label spacing as a numerical equality test
- confidence: sure

## The comparison lamp in Role jumps between sampled gains
- where: site/src/explainers/Role.tsx:106 (Role draw)
- scenario: Select max with Same role on and gain 1, then scrub to 1.035 seconds. The frame at about 1.033 seconds is about 0.83 percent through the handover, giving an ungrouped gain of about 0.992. The alternate lamp reads 1.000 from the all-A sample, then jumps as playback crosses the next rounding boundary. Its marker also uses that sampled gain at the current horizontal position.
- evidence: read
- severity: low
- fix: site/src/explainers/Role.tsx
- size: function
- cause: nearest-sample lookup for a live comparison
- confidence: sure

## Signal's lamp labels run past the canvas edge on phones
- where: site/src/explainers/Signal.tsx:119 (Signal draw)
- scenario: At a 288 px stage width, the right-hand label starts near x=263, giving “Slewed” and a five-character numeric reading about 25 px before the canvas clips them. The plot and lamp labels need space within the same canvas.
- evidence: read
- severity: medium
- fix: site/src/explainers/Signal.tsx
- size: function
- cause: the side column reserves no measured space for lamp labels
- confidence: sure

## Role clips and overlaps the voice weight readouts on phones
- where: site/src/explainers/Role.tsx:124 (Role draw)
- scenario: At a 288 px stage width, the weight readouts are centered about 26 and 69 px from the left edge. Each is about 79 px wide in the 12 px monospace face. The first starts outside the canvas and the two lines overlap horizontally, so the individual weights cannot be read.
- evidence: read
- severity: medium
- fix: site/src/explainers/Role.tsx
- size: function
- cause: proportional lamp spacing paired with fixed-width labels
- confidence: sure

## Files read

site/src/explainers/Home.tsx
site/src/explainers/Mix.tsx
site/src/explainers/Role.tsx
site/src/explainers/Signal.tsx
site/src/explainers/Voice.tsx
site/src/explainers/hues.ts

<!-- done: 14 findings, files read: 6 -->
