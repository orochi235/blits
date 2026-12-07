## Channel's number line pins valid folded results to the wrong value
- where: site/src/explainers/Channel.tsx:95 (Channel draw)
- scenario: Select sum, set both writes to 2 and both weights to 1, and scrub to the start. Folded prints 4.000 but its dot and bar stop at 3. At the other end, both writes at −1 also produce a result outside the axis.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fixed axis excludes reachable folds
- confidence: sure

## Channel's lamp labels are clipped and its value rows overlap on phones
- where: site/src/explainers/Channel.tsx:72 (Channel draw)
- scenario: At a 320px canvas the lamp-name baseline is about 7px, clipping the tops of the names. The lower panel gets about 107px, but below roughly 298px canvas width it falls under the 100px needed for three rows and their axis padding. For example, at a 260px canvas the name baseline is about 3px and the rows have only about 14px each instead of 18px.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed vertical split without minimum content heights
- confidence: sure

## Channel's caption says every fold has a rest value
- where: site/src/explainers/Channel.tsx:66 (Channel)
- scenario: Select last and set both weights to zero. The result is absent and the number line shows no rest marker. The caption gives the resting-value explanation used for sum, mul and max without explaining that last has no rest and drops writes.
- evidence: read
- severity: low
- fix:
- size: line
- cause: shared caption assumes a rest value
- confidence: sure

## Score says cutting line 2 advances its own chords
- where: site/src/explainers/Score.tsx:72 (Score caption)
- scenario: With chords enabled at the default tempo and lag, cut line 2 at 9000 ms. Its accompanying chord voice already started with line 2 at about 7800 ms and has its own full duration. The event fades only the lead handle. The answer and the answer's chords can move earlier, but the chord under line 2 neither starts earlier nor ends with the cut, so it can sound over the early answer.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/song.ts
- size: function
- cause: lead cut is independent of the chord voice's end
- confidence: sure

## Score applies the cut on the preceding mix frame
- where: site/src/explainers/Score.tsx:54 (scene)
- scenario: With default settings, set the cut to 9000 ms. The player runs this event before syncing the 9000 ms frame. The untimed fade stamps the current mix time, still the previous frame, so the first frame at the requested cut already shows a partially faded line and the shortened end is early by one frame.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fade event runs before the target sync
- confidence: sure

## Score's canvas clips lyrics and the lead ball on phones
- where: site/src/explainers/Score.tsx:77 (Score draw)
- scenario: At a canvas width of 320 px, the default lead line begins 96 px from the left at a fixed 22 px font and can run past the right edge. The 0.36 aspect leaves the lead baseline about 42 px down, while the ball reaches 52 px above that baseline at mid-hop, clipping it at the top.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/stage.ts
- size: function
- cause: fixed text and hop sizes in a shrinking stage
- confidence: sure

## Score computes the ball's bounce in the renderer
- where: site/src/explainers/Score.tsx:76 (Score draw)
- scenario: Play any sung syllable. The draw path passes the pose to stage(), which uses Math.sin(p * Math.PI) to generate the vertical bounce every render. The voice supplies hop progress, but the bounce itself is absent from the voice pose a probe or the debug panel can read. CLAUDE.md assigns motion and easing to voices and leaves drawing to the frame loop.
- evidence: read
- severity: low
- fix: site/src/explainers/score/song.ts, site/src/explainers/score/stage.ts
- size: design
- cause: bounce easing lives in stage drawing
- confidence: sure

## Signal drives the host waveform from the explainer's separate clock
- where: site/src/explainers/Signal.tsx:53 (scene.syncing)
- scenario: Play or scrub any input. The waveform samples the player frame index multiplied by FRAME, and the playhead advances that index using its own time and RAF delta. The player sends synthetic timestamps to sync and the input ignores the mix timestamp. The gray trace and lamp likewise regenerate input from the frame index. CLAUDE.md requires the mix clock to drive the demo.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/playhead.ts, site/src/explainers/kit/player.ts
- size: design
- cause: waveform and playback keyed to a host playhead
- confidence: sure

## Signal's current lamps disagree with the trace while settling
- where: site/src/explainers/Signal.tsx:116 (Signal draw)
- scenario: Switch to square input and blur the window while the gate is on. The explainer's focus settle scales the lamp's current pose toward 0 but leaves frame.history intact, so the right edge labeled now stays at 1 while the Gated lamp reads 0.000. The same split occurs for the Slewed lamp.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: lamps read settled poses while the trace reads unmodified samples
- confidence: sure

## Signal draws adjacent threshold labels on top of each other
- where: site/src/explainers/Signal.tsx:97 (Signal draw)
- scenario: At a 320px canvas, set on to 0.60 and off to 0.55, a valid pair one slider step apart. The 94px plot puts their text baselines about 4px apart at the same x coordinate in a 13px font, so the two labels overlap.
- evidence: read
- severity: low
- fix:
- size: function
- cause: threshold labels have no collision handling
- confidence: sure

## Signal paints over the input trace when slew is disabled
- where: site/src/explainers/Signal.tsx:106 (Signal draw)
- scenario: Set Slew rise and Slew fall to zero. The outputs then coincide with the input at every sample, and the later opaque 2.5px slew stroke covers the earlier 1.5px gray stroke. The caption still tells the viewer to identify the gray input line.
- evidence: read
- severity: low
- fix:
- size: line
- cause: coincident traces use opaque solid strokes with the wider one on top
- confidence: sure

## Files read
site/src/explainers/Channel.tsx
site/src/explainers/Score.tsx
site/src/explainers/Signal.tsx

<!-- done: 11 findings, files read: 3 -->
