## Span child score starts from zero even when the fit retains its seek
- where: apps/playground/src/blits/score.ts:81 (clipsOf)
- scenario: Cue a 400 ms keys voice with seek 200 in an unbounded span. The engine's refit preserves the pending child's initial elapsed and fits the remaining 200 ms. The score drops seek, calculates a full pass from phase zero, and projects a hit at local 100 ms after the fitted start instead of using the seek-adjusted hit origin. Reading the fitted end can cut the bar but cannot restore the missing phase or hit origin.
- evidence: read
- severity: medium
- size: function
- cause: fitted placement treated as a reset of elapsed
- confidence: sure

## Nested group bar starts when its reversing parent stops reaching it
- where: apps/playground/src/blits/scoreHeaders.ts:32 (headerOf)
- scenario: Take the nested-owner regression in score-placed.test.ts. The outer owner starts at 100 ms, seeks to 600 ms and runs at −1. Its inner group starts at outer-local 200 ms, so it is eligible during the initial interval and crosses its authored start at score 500 ms on the way out. Its child is drawn from score 200 ms, but the inner header gives HeaderLane a start of 500 ms and displays no bar over that earlier activity. The function computes a chronological entry for laying out descendants but the header bar still uses the cue mark.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx
- size: function
- cause: reverse cue mark used as chronological bar start
- confidence: sure

## Pending groups display a full bar at an unresolved start
- where: apps/playground/src/blits/scoreHeaders.ts:25 (headerOf)
- scenario: Give a span a start anchor waiting on an unannounced cue, as in scoreHeaders.test.ts. Its placement has no start, so headerOf suppresses its budget and hits but still sends its saved start and an infinite end to HeaderLane, which paints an open bar. An equally pending voice has only a lane and no bar. The span has no playable interval until its start resolves.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx
- size: function
- cause: unresolved placement falls back to a live-looking extent
- confidence: sure

## A paused cue's reachable hits disappear from the score
- where: apps/playground/src/blits/clip.ts:168 (clipOf)
- scenario: Cue a finite keys voice at rate 0, seek 200, with a hit at 100 ms. Its clock reads 200 from the cue. Book.scan includes the hit on the first scan and timeWith places it at the cue, but the score drops all ticks when the rate is zero. A group with the same clock setup loses its hit notch through the same sign check.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/scoreHeaders.ts
- size: function
- cause: paused clocks treated as unable to reach any hit
- confidence: sure

## Reverse endless loops lose the pass phase of a negative seek
- where: apps/playground/src/blits/clip.ts:93 (playOf)
- scenario: In the backward preset, set the backward voice to loop forever and set its seek to −250 ms. With its 1000 ms pass and rate −1, the engine plays below zero and reaches the next reverse pass boundary 750 ms after the cue. The score clamps the seek to zero and puts its first pass divider 1000 ms after the cue.
- evidence: read
- severity: low
- size: function
- cause: finite reverse lower bound applied to a beginless loop
- confidence: sure

## An endless patch's negative seek drops its lead time
- where: apps/playground/src/blits/clip.ts:84 (playOf)
- scenario: Cue a spring at rate 1 with seek −200 ms and a hit at local 100 ms. The engine hides it until 200 ms after the cue and places the hit at cue plus 300 ms. The score paints the body from the cue and places the notch at cue plus 100 ms because its endless-pass branch returns before calculating a lead.
- evidence: read
- severity: medium
- size: function
- cause: endless pass bypasses seek-to-time conversion
- confidence: sure

## Files read

apps/playground/src/blits/clip.ts
apps/playground/src/blits/keyed.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/scoreHeaders.ts

<!-- done: 6 findings, files read: 5 -->
