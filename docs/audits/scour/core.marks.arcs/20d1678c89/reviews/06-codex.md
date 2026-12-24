## A part can survive its retirement boundary when a frame skips a clock turn
- where: src/engine/marks/arcs.ts:200 (settleArcs)
- scenario: Without history, cue a 100 ms enter followed by a 400 ms active. At arc time 50, ramp the arc from rate 1 to -1 over 240 ms. Its clock peaks at 110. A sync at the peak retires the enter, so it cannot return when the clock reads 90 on the way back. A sync that skips the peak and lands at 90 leaves the enter alive and visible. Whether a part has already left should follow the boundary crossing in both frame schedules.
- evidence: read
- severity: medium
- size: function
- cause: part retirement tests only the sampled clock reading
- confidence: sure

## Part marks use the previous frame's reduced-motion setting
- where: src/engine/marks/arcs.ts:219 (partEnd)
- scenario: Use a dynamic reduction setting and a 40 ms blend. Give the enter voice a 300 ms patch, a part duration override of 100 ms, and an internal mark at 115 ms. Change the reduction setting to true after a sync and query marks before the next sync. The index notices the changed setting but still lists the mark using the old 120 ms boundary. With reduced motion the enter stops contributing at 100 ms.
- evidence: read
- severity: medium
- size: line
- cause: the mark calculation uses the sampled reduction flag
- confidence: sure

## Reversing a voice removes a custom mark it already reached
- where: src/engine/marks/marks.ts:238 (insideOf)
- scenario: With history enabled, cue a 300 ms voice with `marks: { beat: 50 }`, sync to 100 ms, then set the voice's rate to -1 and query the marks covering its first 100 ms. The direction guard drops `beat` even though the voice already reached it running forward at 50 ms. A reached mark should remain listed while the clock runs back.
- evidence: read
- severity: medium
- size: function
- cause: current direction gates historical forward crossings
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/marks.ts

<!-- done: 3 findings, files read: 3 -->
