## A negative seek on a backward endless voice shifts every pass divider
- where: apps/playground/src/blits/clip.ts:93 (playOf)
- scenario: Set a 1000 ms voice to Loop Forever, rate -1, and seek -250. Blits plays negative passes, with the next boundary at local time -1000, 750 ms after the cue. The lane clamps the seek to 0 and draws the first divider 1000 ms after the cue.
- evidence: read
- severity: low
- fix:
- size: function
- cause: finite reverse bounds applied to a beginless voice
- confidence: sure

## A reverse owner hides the gap between staggered subject entries
- where: apps/playground/src/blits/clip.ts:261 (placeFrom)
- scenario: Give a rate -1 owner a seek of 900 ms and a 400 ms forward child at local start 100, with subject delays of 0 and 100 ms. The child cue lies at score time 800. Its subjects enter at score times 300 and 400, and the lane starts at 300. The stagger strip is absent because the original spread calculation puts both entries at zero relative to a reverse cue from the child's end.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reverse placement retains stagger geometry calculated for a different cue
- confidence: sure

## A reverse owner places the pass dividers out of phase when all subjects are delayed
- where: apps/playground/src/blits/clip.ts:204 (entryOf)
- scenario: Give a rate -1 owner a seek of 850 ms and a forward child at local start 100 with two 400 ms passes and a constant 100 ms stagger. At score time 0 the child clock reads 750 ms, so every subject is at 650 ms and reaches the 400 ms boundary at score time 250. The lane computes its phase from 750 ms and puts the divider at 350.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reverse entry phase omits the subject delay
- confidence: sure

## An inline custom pointer ease exhausts the circle cache for a fixed radius
- where: apps/playground/src/blits/pointer.ts:57 (aroundIn)
- scenario: Use the weight expression `s => around(6, { ease: u => u * u })(s)` on a 20 by 20 stage. Each subject creates a new function object for the same curve. The first 128 calls fill the cache and the rest throw, so weights fall back to zero. Later frames continue throwing even when the pointer and curve stay fixed.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: retaining every custom ease by function identity for the lifetime of the mix
- confidence: sure

## A backward endless child disappears from the interval where a backward owner plays it
- where: apps/playground/src/blits/clip.ts:190 (entryOf)
- scenario: Give a rate -1 owner a seek of 1000 ms and a 400 ms child at local start 100 with rate -1, Loop Forever, and no seek. Blits starts the child's clock at local time 0 at its cue and plays its negative-time passes from score time 0 until the owner crosses that cue at 900 ms. The lane assumes the child's cue reads infinity, abandons reverse placement, and draws an open-ended clip starting at 900 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reverse entry assumes an infinite cue position and a zero lower bound for a beginless child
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
