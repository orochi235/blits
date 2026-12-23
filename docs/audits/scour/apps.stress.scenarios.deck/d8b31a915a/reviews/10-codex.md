## Deck cards clip in a narrow browser pane
- where: apps/stress/src/scenarios/deck/view.ts:23 (draw)
- scenario: Open the deck in a 200 px wide embedded browser pane. The stress page's horizontal padding and canvas borders leave 166 px to draw into. At the start of each entrance the card is 180 px wide at x=16, so its right edge lies 30 px beyond the canvas. The card remains wider than the canvas even after the entrance moves it. The card and its travel should fit the drawing area.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: fixed card width and travel based on a fixed minimum canvas width
- confidence: sure

## Files read

apps/stress/src/scenarios/deck/build.ts
apps/stress/src/scenarios/deck/done.ts
apps/stress/src/scenarios/deck/scenario.ts
apps/stress/src/scenarios/deck/script.ts
apps/stress/src/scenarios/deck/view.ts

<!-- done: 1 findings, files read: 5 -->
