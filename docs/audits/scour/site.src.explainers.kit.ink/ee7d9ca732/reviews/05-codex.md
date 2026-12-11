## Horizontal touch scrubbing stops when capture transfers from the track to the slider
- where: site/src/explainers/kit/Timeline.tsx:132 (Timeline)
- scenario: Start a one-finger swipe on the track SVG on a touch screen. The browser implicitly captures the touch on the hit element. The first horizontal move beyond the slop threshold seeks once and transfers capture to the slider. The resulting lostpointercapture from the hit element bubbles to the slider and clears its press, so subsequent moves and release no longer scrub. Only losing the slider's own capture should clear its drag.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: bubbled capture-loss event mistaken for loss of the slider's capture
- confidence: sure

## The number-line axis collapses or reverses in a narrow viewport
- where: site/src/explainers/kit/draw.ts:66 (numberLine)
- scenario: Open the Channel explainer in a 168 CSS px viewport, for example by zooming a narrow browser window. The mobile page padding and the stage width measurement leave a 136 px canvas. Both ends of the axis land at x=72, so distinct values and ticks share one position. At 160 CSS px the stage is 128 px wide and the axis runs backward, showing greater values to the left. The scale should reserve positive width so it can still distinguish and order values.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed side gutters consume the entire plot width
- confidence: sure

## Files read

site/src/explainers/kit/Ledger.tsx
site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/courses.ts
site/src/explainers/kit/draw.ts
site/src/explainers/kit/ink.ts

<!-- done: 2 findings, files read: 5 -->
