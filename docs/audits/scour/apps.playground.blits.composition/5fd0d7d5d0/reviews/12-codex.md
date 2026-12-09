## A backward owner can hide its backward looping child's entire clip
- where: apps/playground/src/blits/clip.ts:163 (passWindow)
- scenario: Give a backward owner a 1000 ms seek. Cue a backward, endlessly looping 500 ms keys child at owner time 500 ms with a seek of 250 ms. The child is already inside the owner's window at score time 0, with a local reading of -250 ms. Its clock runs forward through zero at score time 250 ms and can play until the owner crosses the cue at score time 500 ms. The score instead treats zero as the end of its playable range and cuts its passes off at 250 ms. With a 600 ms child seek, the initial reading is already positive and the entire clip is empty.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: beginless window uses zero as an upper phase boundary
- confidence: sure

## Blend-mode color tracks misread CSS accents
- where: apps/playground/src/blits/course.ts:154 (tracing)
- scenario: With a multiply color voice and a CSS accent such as rgb(122, 162, 255), Stage passes the CSS token through the app to tracing. The stage resolves the accent to 0x7aa2ff through packedColor. Tracing drops the first character and parses the rest as hexadecimal, yielding NaN and giving toHex the wrong underlay. The score's color stripe therefore disagrees with the stage.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: hex-only backdrop conversion
- confidence: sure

## A stagger moves hit notches off the voice clock
- where: apps/playground/src/blits/clip.ts:139 (clipOf)
- scenario: Cue a 500 ms keys voice at 0 with a 100 ms stagger for every subject and a hit at 200 ms. The booker uses the voice clock and schedules the hit at 200 ms. The clip has a 100 ms lead and no tickStart, so tickTimes uses bodyStart as phase zero and draws the notch at 300 ms.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/Marks.tsx
- size: function
- cause: hit phase falls back to the first subject's phase
- confidence: sure

## Adding a stagger can hide a durationless backward function's entire clip
- where: apps/playground/src/blits/clip.ts:189 (staggeredWindow)
- scenario: Set a function patch's period to 0, its rate to -1, and its stagger to `() => 100`, with a constant glow result. The engine treats the backward durationless patch as beginless and accepts the subject's negative clock reading. The score only applies its beginless rule to positive periods. Its fallback interval ends at -100 ms, so it marks the clip empty from the cue even though the function plays.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: positive-period requirement for beginless stagger handling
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

<!-- done: 4 findings, files read: 8 -->
