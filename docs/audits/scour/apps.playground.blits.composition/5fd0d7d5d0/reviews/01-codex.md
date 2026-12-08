## Backward endless clips lose the starting phase of a negative seek
- where: apps/playground/src/blits/clip.ts:92 (playOf)
- scenario: Play a 1000 ms patch backward at rate -1 with loop enabled and seek -250. The engine's beginless voice plays negative elapsed times and reaches the next pass boundary after 750 ms. The score clamps the seek to 0 and draws its first divider after 1000 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: finite lower bound applied to beginless playback
- confidence: sure

## Reverse-owned staggered clips position pass dividers using unstaggered time
- where: apps/playground/src/blits/clip.ts:204 (entryOf)
- scenario: Put a rate-1 voice with two 500 ms passes and a constant 200 ms stagger under a rate -1 owner that starts 1100 local ms ahead of the child's cue. At owner entry the voice clock reads 1100, but each subject reads 900 and crosses its next divider 400 ms later. The score clamps the unadjusted 1100 to 1000 and draws the divider 500 ms later.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: interval entry accounts for delay but pass phase does not
- confidence: sure

## Reverse-owned clips drop the start spread between staggered subjects
- where: apps/playground/src/blits/clip.ts:264 (placeFrom)
- scenario: A rate-1 child with one 400 ms pass and subject delays of 0 and 100 runs under a rate -1 owner that starts far enough ahead to play the whole child. The 100 ms subject enters 100 ms ahead of the zero-delay subject. The clip is relocated to the earliest entry, but its spread stays zero because spreadOf computed it as if both subjects were already in their pass at a standalone backward cue.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: spread retained from the pre-placement cue
- confidence: sure

## Angle tracks can erase whole turns between score samples
- where: apps/playground/src/blits/course.ts:215 (tracksOf)
- scenario: On a 120-second score, a looping 500 ms function patch returns turn = 360 * phase using the angle fold rule. The default 241 sample points are 500 ms apart. Each sample sees the same wrapped angle, so the track can omit the rotation entirely even though tracing already probes the intermediate frames and each frame moves only 12 degrees.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rotation is unwrapped after intermediate readings are discarded
- confidence: sure

## Weight tracks hide a voice that freezes before its cue
- where: apps/playground/src/blits/course.ts:105 (weighing)
- scenario: A voice cued at 200 ms with freeze "before", weight 1 and no fade already applies its first frame at 0 ms. After the pull its handle is still pending and weightOf returns 1, as in test/freeze.test.ts. The course sampler skips every pending handle to account for owners and records 0 for this voice.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: pending-owner check also filters audible pending voices
- confidence: sure

## The score fills the hidden lead of a durationless patch
- where: apps/playground/src/blits/clip.ts:84 (playOf)
- scenario: Give a period-0 function patch seek -300 and rate 1, with no freeze and a cue at 100 ms. The mixer hides the patch until 400 ms, but the score draws its open body from 100 ms. A hit at voice time 50 is consequently drawn at 150 ms instead of 450 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: durationless playback bypasses seek and lead handling
- confidence: sure

## Restamping a broken stagger preserves the old delay preview
- where: apps/playground/src/blits/stamps.ts:93 (stampDelays)
- scenario: Stamp a valid stagger, then pass the stamped flow back to stampDelays with the same voice's stagger changed to a syntax error. The function supports refreshing an existing stamp, but the invalid-expression branch returns the old grid and spread. The preview still shows values from the previous expression instead of clearing them.
- evidence: read
- severity: low
- fix:
- size: function
- cause: failed preview leaves derived node fields intact
- confidence: sure

## Paused children under reverse owners are drawn from their exit
- where: apps/playground/src/blits/clip.ts:188 (entryOf)
- scenario: Start a rate -1 owner at local 600 ms with a child cued at local 100 ms, paused at seek 200 in a 400 ms pass. The child can show its held pose when the owner enters at score time 0, until the owner crosses the child's cue at 500 ms. The score assigns 500 ms as the clip start and skips reverse placement because the child's effective rate is zero, so its body omits the held interval.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reverse placement requires a moving child clock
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

<!-- done: 8 findings, files read: 8 -->
