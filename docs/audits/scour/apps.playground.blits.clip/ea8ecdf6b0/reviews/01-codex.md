## An enclosing hard cut erases a subgroup’s fade already in progress
- where: apps/playground/src/blits/scoreHeaders.ts:66 (headerOf)
- scenario: An outer owner ends hard at 600 ms. Its inner owner has a member that plays through 800 ms, a 1,000 ms fade-in, and an anchored out at 400 ms with a 400 ms fade-out. The inner weight turns at 0.4 and falls to 0.2 by the outer cut. The inner header first computes its fade peak, then drops both the peak and the fade-out when it inherits the outer end. Its shortened fade-in instead reaches full height at 400 ms and stays there until the cut.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: design
- cause: inherited end replaces the subgroup’s own fade envelope
- confidence: sure

## A parent’s hard cut speeds up a voice’s own fade-out on the score
- where: apps/playground/src/blits/clip.ts:377 (clipOf)
- scenario: A single 400 ms voice pass has a 400 ms fade-out and runs under an owner with a hard end at 600 ms. The engine starts the fade at 400 ms and cuts it at 600 ms while it still has half its weight. The placed end is capped at 600 ms, and clipOf treats that as the voice’s own fade end and draws a 200 ms fade reaching zero at the cut.
- evidence: read
- severity: medium
- size: function
- cause: owner-clipped end mark is used as the voice’s own fade end
- confidence: sure

## A late-opening owner’s subgroup starts at full drawn weight
- where: apps/playground/src/blits/scoreHeaders.ts:53 (headerOf)
- scenario: An owner opens at 1,000 ms with seek 500. A subgroup cued at owner time 100 has a 200 ms fade-in and a member that remains live at the opening. Its cue mark is at 600 ms, but the engine starts its fade at 1,000 ms when the owner opens. The header keeps the earlier cue as the fade origin through headerExtent, so the subgroup already draws at full height when it enters. Adding an anchored out at 1,100 ms also makes the header miss the interrupted rise.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: function
- cause: header fade origin follows the projected cue instead of the actual opening
- confidence: sure

## A stopped voice loses its cue hit when stagger delays every subject
- where: apps/playground/src/blits/scoreHits.ts:10 (hitsOn)
- scenario: Cue a stationary voice at 500 ms with a 400 ms period, seek 100, a 300 ms stagger for every subject, and a hit at voice time 50. The booker reaches the hit at the cue on the undelayed voice clock. The score sets a zero-offset tick but leaves it on the subject-pass path, where the empty clip has a pass end of 500 ms and tickTimes drops the hit at that boundary.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/Marks.tsx
- size: function
- cause: stationary hit ticks use the subject pass extent
- confidence: sure

## Files read

apps/playground/src/blits/clip.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/scoreHeaders.ts
apps/playground/src/blits/scoreHits.ts

<!-- done: 4 findings, files read: 4 -->
