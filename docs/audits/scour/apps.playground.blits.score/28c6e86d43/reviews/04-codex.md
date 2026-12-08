## A fitted voice's clip ignores the seek its clock retains
- where: apps/playground/src/blits/score.ts:81 (clipsOf)
- scenario: Set a span child's 400 ms keys patch to two passes with seek 300 and add a hit at voice ms 350. At rate 1 the fitter retains the seek, leaving 500 ms of playback and placing the hit 50 ms into the fitted clip. The score builds the clip as though it started at voice ms 0, placing the hit 350 ms in and drawing its first pass divider at 400 ms. A cut from the fitted end does not correct either position.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts
- size: function
- cause: fitted layout discards the initial elapsed time
- confidence: sure

## Reverse entry uses the unstaggered phase for pass dividers
- where: apps/playground/src/blits/clip.ts:204 (entryOf)
- scenario: Give every subject a 200 ms stagger on a two-pass 400 ms keys voice at local start 100, then cue its owner at rate -1 with seek 650. At the owner's entry the child's clock reads 550 and every subject reads 350. The subjects run back through only the first pass. The clip correctly measures 350 ms of visible playback but computes its phase from 550, so it draws a spurious divider after 150 ms.
- evidence: read
- severity: medium
- size: function
- cause: the delay is applied to the interval but omitted from the phase
- confidence: sure

## An endless backward child appears on the wrong side of its cue under a reverse owner
- where: apps/playground/src/blits/clip.ts:190 (entryOf)
- scenario: Under an owner at rate -1 with seek 1000, put an endless 400 ms keys voice at local start 200 and rate -1 with no seek. Blits anchors the beginless child at elapsed 0 and plays its earlier passes while the owner's reading falls from 1000 to 200. The score substitutes Infinity for that cue reading, skips reverse entry, and draws an endless clip forward from 800 ms, where the child instead leaves.
- evidence: read
- severity: medium
- size: function
- cause: finite reverse cue default applied to a beginless voice
- confidence: sure

## A reverse owner's child loses the stagger between subject entries
- where: apps/playground/src/blits/clip.ts:263 (placeFrom)
- scenario: Cue a one-pass 400 ms keys child at local 100 under a rate -1 owner with seek 1000. Subjects with stagger delays of 100 and 0 enter at score ms 400 and 500 respectively. The clip is moved to 400, but its spread remains zero because the earlier calculation assumed the reverse cue was at the child's end and both subjects had entered together.
- evidence: read
- severity: medium
- size: function
- cause: spread is kept from a different cue origin after reverse placement
- confidence: sure

## A periodless forward voice draws its body and hits before its clock reaches zero
- where: apps/playground/src/blits/clip.ts:84 (playOf)
- scenario: Set a function patch's period to 0 in the Patch panel, cue it at rate 1 with seek -200, and add a hit at voice ms 50. Its subjects first show 200 ms after the cue and the hit falls 250 ms after it. The early return drops the lead for a patch without a period, so the clip starts at the cue and draws the hit just 50 ms later.
- evidence: read
- severity: medium
- size: line
- cause: the periodless return skips the forward lead calculation
- confidence: sure

## An endless backward clip loses its pass phase when cued before zero
- where: apps/playground/src/blits/clip.ts:93 (playOf)
- scenario: Cue an endless 400 ms keys voice at rate -1 with seek -100. A beginless voice plays the pass before zero, so the first divider belongs 300 ms after the cue. The score clamps -100 to zero and draws its first divider after 400 ms.
- evidence: read
- severity: low
- size: function
- cause: the finite lower bound is used for a beginless loop
- confidence: sure

## A subgroup under a reverse owner is drawn starting where it stops owning its children
- where: apps/playground/src/blits/scoreHeaders.ts:25 (headerOf)
- scenario: Cue an outer owner at rate -1 with seek 1000 and put an inner owner at local start 400. A 200 ms child at local 100 under the inner owner plays from score ms 300 to 500. The inner owner's local start is crossed backward at score ms 600. Its header uses that exit as the left edge of its bar, leaving the entire playing child interval without a corresponding group bar.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx
- size: design
- cause: a reverse crossing is treated as the start of the visible extent
- confidence: sure

## A paused child under a reverse owner is drawn after its owner passes the child's cue
- where: apps/playground/src/blits/clip.ts:188 (entryOf)
- scenario: Cue an owner from seek 1000 at rate -1 and a keys child inside it at local start 200 with rate 0 and seek 100. With no freeze, the child holds its in-pass pose while the owner reads from 1000 down to 200, then leaves. The reverse placement rejects a zero child clock, so the score starts the held clip at the 800 ms crossing instead of showing the hold from 0 to 800.
- evidence: read
- severity: medium
- size: function
- cause: reverse placement requires a moving child clock
- confidence: sure

## A periodless child under a reverse owner is drawn from its exit
- where: apps/playground/src/blits/clip.ts:188 (entryOf)
- scenario: Cue a period-0 function patch at local start 200 at rate 1 under a rate -1 owner with seek 1000. The function has nonnegative local time and contributes from score ms 0 until the owner crosses 200 at score ms 800. The period check bypasses reverse placement, so its open clip starts at 800 and omits the time where the function contributes.
- evidence: read
- severity: medium
- size: function
- cause: reverse placement assumes a finite pass is needed to establish an interval
- confidence: sure

## Files read

apps/playground/src/blits/clip.ts
apps/playground/src/blits/keyed.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/scoreHeaders.ts

<!-- done: 9 findings, files read: 5 -->
