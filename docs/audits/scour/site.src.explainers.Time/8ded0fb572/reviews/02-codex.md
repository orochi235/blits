## Patch plot markers keep the solo voices' values after a handle seek
- where: site/src/explainers/Patch.tsx:306 (Patch)
- scenario: Use the debug panel to seek the main fn voice from phase 0 to phase 0.5 without moving the mix clock. The plot's horizontal cursor and the rail follow the main voice, but the plot marker still takes its vertical coordinate from the unseeked solo voice. The marker should show the value of the same voice whose phase it marks. The keys plot has the same split at line 313.
- evidence: read
- severity: medium
- size: function
- cause: phase and value come from different voice instances
- confidence: sure

## The Patch easing marker resets at the midpoint where the sampled segment ends
- where: site/src/explainers/Patch.tsx:320 (Patch)
- scenario: Seek the keys handle to exactly 1500 ms with the default easing. The keys voice is at the end of the rising segment, where the sampler reads easing progress 1, but the inset selects the next segment at progress 0 and displays its marker at the bottom. It should show the easing progress used to sample the keys value at that instant.
- evidence: read
- severity: low
- size: line
- cause: mismatched keyframe boundary comparison
- confidence: sure

## The maximum spring gap silently disables a finite step cap
- where: site/src/explainers/State.tsx:69 (scene)
- scenario: Set “Left unprobed for” to 3000 ms and select a finite cap of 3000 ms. The last probe is one frame before 1700 ms and the first returning probe is at 4700 ms, so the step spans about 3016.7 ms. The scene drops maxDt at 3000 ms and hands the spring the full gap. Only the uncapped setting should omit maxDt. The shaded-window caption at line 214 repeats the same cutoff.
- evidence: read
- severity: low
- size: function
- cause: gap bound omits the frame before the window
- confidence: sure

## The spring's frozen-status text overlays the steady rail on phones
- where: site/src/explainers/State.tsx:151 (rails)
- scenario: View the default spring demo in a 320 px viewport, which leaves a 288 px canvas. During the gap the lower row's “not probed: frozen” baseline is about y=42, across the upper rail at about y=43 and within its tick marks. The status should sit in its own row without obscuring the steady spring.
- evidence: read
- severity: low
- size: function
- cause: fixed annotation offset exceeds the available row spacing
- confidence: sure

## The maximum catch-up gap can hide the catch-up for every pass
- where: site/src/explainers/Time.tsx:55 (catching)
- scenario: Set “B unprobed for” to 4500 ms and leave the default boomerang playback running. B can resume only at exactly 6000 ms. The player reflects a frame that overshoots the end back below 6000 ms, so in ordinary playback B may never show a returning probe or catch-up jump. The demo should leave time to show the outcome before playback turns around.
- evidence: read
- severity: medium
- size: line
- cause: the recovery point coincides with an endpoint playback can skip
- confidence: sure

## Starting the hidden interval at zero labels a sweep that never started as over
- where: site/src/explainers/Time.tsx:298 (sweeper)
- scenario: Set “Hide the tab at” to 0 ms and scrub to the start. The player has skipped all syncs and probes, so both poses are empty. Both rows report “The pass is over: no sweep” alongside “Hidden: no frames”, even though neither pass has begun. The empty initial pose should have a waiting state.
- evidence: read
- severity: low
- size: function
- cause: an empty pose is treated as completion
- confidence: sure

## The hidden-duration control can promise more time than the demo hides
- where: site/src/explainers/Time.tsx:234 (hiddenOf)
- scenario: Set “Hide the tab at” to 6000 ms and “Hidden for” to 4000 ms. The scene and shading use 6000–8000 ms, so the displayed 4000 ms duration produces a 2000 ms hidden interval. The duration control and timeline should agree about the interval.
- evidence: read
- severity: medium
- size: function
- cause: independently configured start and duration clip at the run boundary
- confidence: sure

## The Hide Tab comparison runs on two independent mix clocks
- where: site/src/explainers/Time.tsx:336 (HideTab)
- scenario: Open the debug panel, select the “with rebase()” mix, and pause or seek it. It has its own Player and transport, so the primary mix and scrubber can keep moving on their separate clock. The scene describes the comparison as running on one clock, and CLAUDE.md requires one shared transport for multiple mixes in a demo. The rebase and no-rebase outcomes need to be modeled as part of the same controlled playback.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/player.ts
- size: design
- cause: the twin constructs an independently clocked player
- confidence: sure

## The stopwatch's unprobed label overlaps the value chart on phones
- where: site/src/explainers/Time.tsx:146 (dials)
- scenario: In a 320 px viewport the default demo has a 288 px canvas. During the gap the “not probed” label extends to a baseline around y=108, inside the number chart that starts at y=83, over the first row around y=104. The label should fit in the dial stage without crossing the A row.
- evidence: read
- severity: low
- size: function
- cause: the annotation baseline falls outside the allotted dial height
- confidence: sure

## The hidden status overlaps the run name in the comparison on phones
- where: site/src/explainers/Time.tsx:302 (sweeper)
- scenario: In a 320 px viewport the default canvas is 288 px wide. When hidden, the run name and “Hidden: no frames” share a baseline with only 152 px between their anchors. The two labels together are wider than that space. Each should remain legible while the tab is hidden.
- evidence: read
- severity: low
- size: function
- cause: fixed label anchors leave insufficient space for both labels
- confidence: sure

## The Patch trail shows a previous pass before either voice has started moving
- where: site/src/explainers/Patch.tsx:275 (Patch)
- scenario: Choose steps with one end jump and scrub to the start. The keys puck is at 0, but its ghosts cluster at 1 because each negative look-back wraps into the end of an imaginary previous pass. The trail should show only positions the voice has already reached.
- evidence: read
- severity: low
- size: function
- cause: modulo wraps look-back times from before the first pass
- confidence: sure

## Hiding at the start removes the clock baseline the rebase comparison needs
- where: site/src/explainers/Time.tsx:261 (hideScene)
- scenario: Set “Hide the tab at” to 0 ms and “Hidden for” to 4000 ms. The first sync in either run happens on return, so both sweeps start there and neither fade has advanced. The unrebased run should count the hidden time against the sweep and fade, while the rebased run should carry on from the start.
- evidence: read
- severity: medium
- size: function
- cause: the hidden window prevents the initial sync
- confidence: sure

## The shared explainer transport advances a separate playhead in JavaScript
- where: site/src/explainers/Patch.tsx:252 (Patch)
- scenario: Play the patch demo in boomerang mode. The shared Explainer integrates animation-frame deltas into a React playhead, caps them at 100 ms, reflects its own accumulator at the ends, and asks Player to reach the resulting timeline position. The ordinary play button likewise stops advancing the React clock without changing the mix rate. A slow frame can therefore advance by less than the mix would from its host timestamp. CLAUDE.md requires wall-frame sync and transport playback controls to drive the mix directly. State and Time use the same explainer transport.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/player.ts
- size: design
- cause: playback state advances an independent frame-loop clock
- confidence: sure

## The spring's moving target is missing from the mix
- where: site/src/explainers/State.tsx:187 (State)
- scenario: Inspect the spring demo in the panel while the dashed post changes position every 1500 ms. The spring publishes only x. The stage and trace independently derive the moving post with target(frame.now), leaving its position outside the mix's visible output. The post should be driven by a probed value from blits so the motion appears in the debug panel as required by CLAUDE.md.
- evidence: read
- severity: low
- size: design
- cause: the draw callback computes the target position from the clock
- confidence: sure

## Files read

site/src/explainers/Patch.tsx
site/src/explainers/State.tsx
site/src/explainers/Time.tsx

<!-- done: 14 findings, files read: 3 -->
