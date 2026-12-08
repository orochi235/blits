## Reverse-owner clips omit part of a child's playback after its cue mark
- where: apps/playground/src/blits/clip.ts:203 (entryOf)
- scenario: An owner starts at score 0 with rate -1 and seek 1000. Its child starts at owner time 500, with rate +1, seek 200 and a single 400 ms pass. The child is inside its pass from score 300 to 700, but the score ends the bar at 500, where the child still has 200 ms left.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: interval clipped at the cue instead of the pass boundary
- confidence: sure

## Reverse-owner clips place a staggered child's pass dividers at the wrong time
- where: apps/playground/src/blits/clip.ts:204 (entryOf)
- scenario: An owner at rate -1 and seek 850 has a forward child at owner time 0, with two 400 ms passes and a constant 100 ms stagger. At score 0 the subject is at voice time 750, so the divider belongs at score 350. The clip clamps the unstaggered time of 850 to 800 and draws the divider at 400.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: stagger affects interval edges but is omitted from phase
- confidence: sure

## Endless backward clips lose the pass phase of a negative seek
- where: apps/playground/src/blits/clip.ts:93 (playOf)
- scenario: A rate -1 voice with 400 ms passes, loop set to true and seek -100 plays backward through negative-numbered passes. The next pass boundary is 300 ms after the cue, when voice time reaches -400. The score puts the first divider at 400 ms because it clamps -100 to zero.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: finite-loop lower bound applied to beginless playback
- confidence: sure

## The course shows a frozen voice's weight as zero before its cue
- where: apps/playground/src/blits/course.ts:105 (weighing)
- scenario: Give a voice weight 1, a nonzero cue time, a visible first keyframe, and freeze before. The mix pulls the first keyframe before the cue while the handle is pending, but the course reports zero throughout that interval because it skips every pending handle's weights.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: pending-owner safeguard applied to frozen child and standalone voices
- confidence: sure

## Mix settings describe the implicit stepping interval as the frame gap
- where: apps/playground/src/blits/composition.ts:164 (MixSettings)
- scenario: An author omits stepMs expecting a stateful patch to step by each actual frame gap, as the comment says. On a 120 Hz display the compile path supplies a fixed 1000/60 ms interval, and only the explicit 'off' setting steps by the frame gap.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: settings documentation conflates default and off
- confidence: sure

## A paused finite clip at its exact end is drawn as an indefinite hold
- where: apps/playground/src/blits/clip.ts:88 (playOf)
- scenario: A one-pass 400 ms voice at rate 0 seeks to 400 with no freeze or fade. The engine ends the voice because its elapsed time has reached its span. The clip reports infinite passes and draws an open-ended bar.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: inclusive upper bound in paused pass check
- confidence: sure

## A backward clip can end before negatively staggered subjects stop playing
- where: apps/playground/src/blits/clip.ts:154 (clipOf)
- scenario: A single 400 ms pass at rate -1 seeks to 100 and all subjects have stagger -200. Each subject starts at local time 300 and plays back to zero over 300 ms. The score calculates 100 ms of remaining playback from the unstaggered seek. Its spread is zero because all subjects start together.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: pass extent computed from the unstaggered clock only
- confidence: sure

## Files read

apps/playground/src/blits/clip.ts
apps/playground/src/blits/color.ts
apps/playground/src/blits/composition.ts
apps/playground/src/blits/course.ts
apps/playground/src/blits/pointer.ts
apps/playground/src/blits/stagger.ts
apps/playground/src/blits/stamps.ts
apps/playground/src/blits/weight.ts

<!-- done: 7 findings, files read: 8 -->
