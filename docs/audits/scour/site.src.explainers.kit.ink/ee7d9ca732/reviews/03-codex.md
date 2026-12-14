## A touch drag can stop when pointer capture moves from a track to the slider
- where: site/src/explainers/kit/Timeline.tsx:132 (Timeline)
- scenario: Begin a horizontal touch drag on a filled SVG path inside an open track. The browser implicitly captures the touch on that path. The slider takes capture on the first horizontal move, then receives the old path's bubbled lostpointercapture event and clears the active press. Further moves and release should keep scrubbing until the slider itself loses capture.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: capture-loss handler also handles descendant capture loss
- confidence: sure

## A second finger can scrub the timeline during a pinch
- where: site/src/explainers/kit/Timeline.tsx:93 (Timeline)
- scenario: Start a two-finger pinch with one finger outside the slider, then place the second finger on a track and lift it before the browser recognizes the zoom. The second finger's non-primary pointerdown acquires the scrub slot and its pointerup seeks and pauses playback. The second contact should leave playback alone.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: secondary touch accepted as a fresh press
- confidence: sure

## Timeline sampling publishes temporary mixes to the debug registry
- where: site/src/explainers/kit/courses.ts:34 (coursesOver)
- scenario: Open the debugger and adjust a control on Home. The track rebuild constructs a preview main mix and three solos. Player creates them without passing `listed: false` to `mix`, so registry listeners receive add and gone notifications for each preview mix during the render. These offline samples are documented as invisible to the debugger.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: line
- cause: preview's listed option stops at the Player constructor
- confidence: sure

## A shortened final sample biases which channel value fills a gap
- where: site/src/explainers/kit/courses.ts:152 (held)
- scenario: Use the gap scene in player.test.ts with both the last event and the duration at four FRAMEs minus 5 ms. The last sample has the value 1 and is plotted at the duration, so the sample at two FRAMEs is closer in plotted time to 1 than to the initial 0. The gap still gets 0 because held compares array indices and treats the two distances as tied.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: nearest sample measured by index instead of time
- confidence: sure

## Clamped tick positions can print several different numbers on top of each other
- where: site/src/explainers/kit/draw.ts:87 (numberLine)
- scenario: The existing nonlinear placement test uses a 400 px canvas, a 0–10 scale, and `place: v => v * 2`. The ticks 6, 8, and 10 all clamp to the right edge. The painter draws all three labels at the same coordinates, producing an unreadable label. Tick spacing needs to hold after coordinates are placed.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: tick spacing computed before placement and clamping
- confidence: sure

## The timeline still depicts a switched-off Home voice at full weight
- where: site/src/explainers/kit/courses.ts:103 (tracksOf)
- scenario: Open Home's tracks and switch off Tint in the voice ledger. The live mix and ledger stop showing Tint's contribution, but its played track continues to display a full-weight color band. Track generation takes only the scene configuration, while the ledger switch changes the live handles and separate switch state. The graph should account for the voice being off.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/Timeline.tsx
- size: design
- cause: timeline courses ignore live voice-switch state
- confidence: sure

## Files read

site/src/explainers/kit/Ledger.tsx
site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/courses.ts
site/src/explainers/kit/draw.ts
site/src/explainers/kit/ink.ts

<!-- done: 6 findings, files read: 5 -->
