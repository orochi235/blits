## A group with a short anchored end is drawn past that end
- where: apps/playground/src/blits/scoreHeaders.ts:22 (endOf)
- scenario: Give an owner a long-running member, start it at 100 ms, anchor its end at 300 ms, and author a 500 ms fade out. The engine clamps the fade's start to 100 ms and ends it at 300 ms. The header already reads the 200 ms placed fade, but sets its end to 600 ms by adding the authored fade to the placed out. This also supplies the wrong group cut to its member and allows the header to show hits after the group ends.
- evidence: read
- severity: medium
- size: function
- cause: extending the placed end with the unshortened authored fade
- confidence: sure

## A parent hard cut erases a subgroup's fade reversal
- where: apps/playground/src/blits/scoreHeaders.ts:68 (headerOf)
- scenario: Start both owners at 0 with a long-running voice in the inner owner. Give the inner owner a 1000 ms fade in and an 800 ms fade out anchored to start at 400 ms. Give the outer owner a hard end at 800 ms. The inner header computes a peak of 0.4 at 400 ms, then drops the peak and outgoing fade when it applies the outer cut. It shows a rise to full weight at 400 ms and stays full through the cut. The subgroup should rise only to 0.4 and fade from there until the hard cut.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: design
- cause: a parent cut replaces the subgroup's own fade envelope
- confidence: sure

## A voice's initial seek hides hit ticks that the booker takes late
- where: apps/playground/src/blits/scoreHits.ts:17 (hitsOn)
- scenario: Cue a 400 ms keyed voice at score time 1000 ms with an initial seek of 200 ms and a hit at voice time 100 ms. The playable score includes 900 ms, where the hit falls, and the player takes the hit late. The clip passes the phase offset to tickTimes, whose lower bound is the voice's entry at 1000 ms, so the hit has no notch. The equivalent group hit draws at 900 ms.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/Marks.tsx
- size: function
- cause: filtering booked hit times by the clip entry
- confidence: sure

## Files read

apps/playground/src/blits/clip.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/scoreHeaders.ts
apps/playground/src/blits/scoreHits.ts

<!-- done: 3 findings, files read: 4 -->
