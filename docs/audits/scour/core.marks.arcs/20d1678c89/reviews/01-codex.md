## Fading during the enter-to-active blend jumps to a different pose

- where: src/engine/marks/arcs.ts:45 (playingSegments)
- scenario: Blend a 100 ms enter into a 300 ms active over 100 ms, with different poses for each part. At 90 ms enter supplies 60% and active supplies 40%. Begin a 100 ms owner fade at that instant. The fade classifies the arc as entering, replaces its segments with a full-weight enter, and immediately drops active. The fade should start at the current blended pose.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the fade replaces the blend with the nominal part at the cut
- confidence: sure

## A reverse arc can cross its start between frames and then play again

- where: src/engine/marks/arcs.ts:184 (settleArcs)
- scenario: Play a 300 ms arc to local time 50 ms, set its rate to -1, and immediately ramp to +1 over 240 ms. If the next frame lands after the ramp, the arc has dipped to -10 ms and returned to 50 ms. The backward retirement branch sees only the positive position and forward heading at the sampled frame, so the arc plays again. With a frame at the first backward crossing of zero, it would have retired there.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: backward settlement checks sampled position without checking crossings between frames
- confidence: sure

## Turning a voice backward erases a custom mark it already reached going forward

- where: src/engine/marks/marks.ts:240 (insideOf)
- scenario: In a mix with history, cue a 300 ms voice at time 0 with `marks: { beat: 50 }`. Sync to 100 ms, then set its rate to -1. A marks query over 0–100 ms loses the beat at 50 ms even though it was reached on the forward leg and remains within the retained history.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: current direction gates historical mark lookup
- confidence: sure

## Reduced motion can erase a mark reached in an earlier arc blend

- where: src/engine/marks/arcs.ts:219 (partEnd)
- scenario: With history and a toggleable reduce callback, give the enter a 300 ms patch, an explicit arc-part duration of 100 ms, and a custom mark at 115 ms. Give the arc an active part and a 40 ms blend. Sync to 125 ms with motion enabled and query the mark at 115 ms. Enable reduced motion and sync again. The same historical query now omits the mark because partEnd moves the enter's old cutoff from 120 ms to 100 ms.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts
- size: design
- cause: historical part boundaries use the current reduced-motion setting
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/marks.ts

<!-- done: 4 findings, files read: 3 -->
