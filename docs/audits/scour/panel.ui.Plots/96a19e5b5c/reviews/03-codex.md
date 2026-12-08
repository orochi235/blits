## A visible track draws continuation arrows for voices that have not started within the window
- where: packages/panel/src/ui/Plan.tsx:119 (LaneRow)
- scenario: A track has one voice in the displayed range and another starting beyond the right edge and ending later. The in-range voice keeps the track visible, then SpanBar clamps the future voice to the right edge and draws an arrow there. No part of that voice intersects the window.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/lanes.ts
- size: function
- cause: lane visibility tested without filtering its spans
- confidence: sure

## Tick labels from different voices overlap on a shared track
- where: packages/panel/src/ui/Plan.tsx:159 (SpanBar)
- scenario: Two voices on the same track have distinct named marks a few pixels apart, such as during a crossfade. Their labels draw on the same baseline and overlap because each SpanBar starts ticksFor with empty collision state. The track should resolve label collisions across its voices.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: label placement scoped to a voice instead of a row
- confidence: sure

## A missing color sample loses to a preceding sample in the same pixel
- where: packages/panel/src/ui/ColorStrip.tsx:53 (cellsOf)
- scenario: With x(t) = t, a red sample at 12.1 followed by an undefined color at 12.8 paints pixel 12 red. Channel disappearance is a normal sample state, and the last sample in the pixel should win, leaving the checkerboard visible there.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing samples skip overlap removal
- confidence: sure

## A voice starting at the right edge draws its entire continuation arrow outside the time axis
- where: packages/panel/src/ui/Plan.tsx:142 (SpanBar)
- scenario: The furthest listed mark starts a looping voice at x = 320 on the default-width plan. SpanBar draws no bar and places the arrow from x = 320 to x = 326. The arrow for a voice continuing past the window should end at the time axis boundary.
- evidence: read
- severity: low
- fix:
- size: function
- cause: full-width arrow starts at the clamped voice start
- confidence: sure

## Samples hidden by an explicit plot range still flatten the visible trace
- where: packages/panel/src/ui/ChannelPlot.tsx:44 (ChannelPlot)
- scenario: Draw times [0, 1, 2, 3], values [10000, 0, 1, 2], and range [1, 3]. The spike at time 0 is clipped but sets the vertical scale, so the visible 0-to-2 rise occupies a fraction of a pixel. Scaling to the displayed segment would preserve the visible variation.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/path.ts
- size: function
- cause: vertical extent computed before applying the time window
- confidence: sure

## A historical weight trace loses its voice name as soon as the voice departs
- where: packages/panel/src/ui/Plots.tsx:57 (Plots)
- scenario: Let a named one-shot voice such as "intro" finish while inspecting the subject it drove. Its weight samples remain in the plot window and its name remains on the plan marks, but hovering the retained weight trace now gives only a numeric ID because the latest voice list no longer includes it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: historical trace labels sourced only from current voices
- confidence: sure

## Files read

packages/panel/src/ui/ChannelPlot.tsx
packages/panel/src/ui/ColorStrip.tsx
packages/panel/src/ui/Plan.tsx
packages/panel/src/ui/Plots.tsx
packages/panel/src/ui/hue.ts
packages/panel/src/ui/lanes.ts
packages/panel/src/ui/panel.css
packages/panel/src/ui/path.ts
packages/panel/src/ui/time.ts

<!-- done: 6 findings, files read: 9 -->

