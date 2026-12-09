## A late-opening owner makes its backward endless child disappear from the score
- where: apps/playground/src/blits/clip.ts:226 (entryOf)
- scenario: An owner starts at score 1000 with rate 1 and seek 500. Its child starts at owner time 0 and has rate -1, loop true, and a 400 ms keys pass. The child can already read its negative elapsed time when the owner opens, but the score intersects the child's interval with a lower bound of zero and draws it empty.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: beginless playback incorrectly requires a reversing owner
- confidence: sure

## Blended color tracks misread CSS accents that the stage resolves
- where: apps/playground/src/blits/course.ts:154 (tracing)
- scenario: Give the playground an accent token of rgb(122, 162, 255) and use a color blend rule such as multiply. The stage resolves the CSS token through packedColor, while the track parses the substring after its first character as hex. The track composites with the wrong backdrop and can show tint samples where the stage shows only the backdrop.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: separate backdrop parser assumes six-digit hex
- confidence: sure

## A stagger shifts the score's hit ticks away from their booked times
- where: apps/playground/src/blits/clip.ts:141 (clipOf)
- scenario: Cue a 400 ms voice at score 1000, with stagger `() => 100` and a hit at voice ms 150. The booker uses the voice clock and books the hit at 1150. The clip's phase defaults to the start of its staggered body, so the score draws the hit at 1250.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/Marks.tsx
- size: function
- cause: hit phase defaults to the subject pass instead of the voice clock
- confidence: sure

## A stopped owner's seek can leave reached child hits off the score
- where: apps/playground/src/blits/clip.ts:139 (clipOf)
- scenario: Start a rate-zero owner at score 1000 with seek 250 and a child at owner time 0. Give the child a 400 ms pass, rate 1, no seek, and a hit at 200. The stationary child reads 250 and the booker places the hit at 1000. The score filters stationary hits against the child's authored seek (default 0) and omits it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: stationary hits use the authored seek instead of the effective initial reading
- confidence: sure

## A stagger can erase a backward durationless patch from the score
- where: apps/playground/src/blits/clip.ts:190 (staggeredWindow)
- scenario: Cue a durationless function patch that writes glow, with rate -1 and stagger `() => 0`. Blits treats the patch as beginless and continues evaluating it as its clock runs below zero. Adding the zero stagger makes the score intersect its clock with the forward-only interval from zero to infinity, so it draws an empty clip where the same voice without a stagger has an open clip.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the staggered beginless path excludes durationless patches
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

<!-- done: 5 findings, files read: 8 -->
