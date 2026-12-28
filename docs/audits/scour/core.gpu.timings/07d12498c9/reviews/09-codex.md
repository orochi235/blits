## A doubled linear easing breakpoint can jump early on the GPU
- where: src/gpu/strays.ts:46 (pointsStray)
- scenario: Give a key segment from 0 to 1 the easing `{ linear: [[0, 0], [0, 0.7], [1, 0.7], [1, 1]] }`. At phase `0.699999988079071`, the CPU is still on the zero plateau. The GPU hits the rounded breakpoint and takes its last output, 1. Both adjacent segments are flat, so the packing check accepts the curve.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: segment comparison skips discontinuities
- confidence: sure

## Moving angle keys can go the opposite way round inside a role
- where: src/gpu/facing.ts:100 (facing)
- scenario: Give two equal-weight keys voices the same role on a degree angle. Over 1000 ms let one move from 10° to 30° and hold the other at 199.999999°. Both endpoint pairs pass the check. At 500 ms the CPU takes the positive arc from 20° and meets at about 110°. The GPU has rounded the held value to 200°, treats the pair as exactly opposite and averages the wrapped values to -70°.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: role eligibility tests only authored stops
- confidence: sure

## A discarded cue can leave its staged stagger buffer allocated
- where: src/gpu/timings.ts:306 (pruneSent)
- scenario: Register 32,768 subjects and cue a GPU keys voice with a named stagger alternating between two delays. Its level codes reach 64 KiB and stage a buffer. Seek back before the cue and make another edit that cuts the cue off the history path. The discarded voice stays parked with state pending, and once placement removes its block, the missing-block fallback keeps its staged entry. Repeating the sequence retains one buffer and voice per discarded cue until relisting or closing.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: pruning checks internal done state instead of the voice lifecycle
- confidence: sure

## A twin check cannot confirm disagreement at a frozen mix time
- where: src/gpu/twins.ts:178 (before)
- scenario: Pause a GPU mix and fold a shader patch whose JS writes 1 and whose WGSL writes 9. Once the first mismatch maps, seek the voice handle to a different phase and fold again while the mix time is still frozen. The new phase still disagrees, but every fold at that mix time is excluded from the retry, so the developer gets no warning until the mix clock advances.
- evidence: read
- severity: low
- fix: src/gpu/side.ts
- size: function
- cause: the retry key identifies mix time instead of the sampled fold state
- confidence: sure

## A twin mismatch blames every sampled runner writing the same channel
- where: src/gpu/twins.ts:114 (compare)
- scenario: Cue two shader patches on a sum channel. One agrees at 1 in JS and WGSL, while the other writes 2 in JS and 9 in WGSL. After mismatches on two folds, the same aggregate difference completes both runner checks and warns that each runner disagrees with its JS. The fold only establishes a channel mismatch and the agreeing runner is marked complete without an independent comparison.
- evidence: read
- severity: low
- fix:
- size: design
- cause: aggregate output disagreement is attributed to individual runners
- confidence: sure

## A barely weighted shader can pass its twin check before its error becomes visible
- where: src/gpu/twins.ts:119 (compare)
- scenario: On a sum channel, cue a shader that returns 1 in JS and 9 in WGSL with a level signal initially at 0.0001. The first fold contributes and is sampled, but its difference of 0.0008 is within the twin tolerance and completes the runner check. Set the level to 1 and fold again. The outputs now differ by 8 and the check never samples them.
- evidence: read
- severity: low
- fix: src/gpu/side.ts
- size: design
- cause: permanent approval from a fold that attenuates the runner's error
- confidence: sure

## Nearly equal weights can flip an antipodal angle blend on the GPU
- where: src/gpu/facing.ts:41 (anglesPart)
- scenario: Cue constant 0° and 180° keys in one angle role with weights 0.5 and 0.50000001. The CPU sees the 180° member as heavier and meets at about +90°. Both weights pack to 0.5, so the GPU takes the equal-weight branch and returns -90°. Eligibility approves the pair because its trial weights test exact equality and widely separated weights only.
- evidence: read
- severity: low
- fix:
- size: design
- cause: eligibility omits weight ratios that round across the equality branch
- confidence: sure

## Files read

src/gpu/facing.ts
src/gpu/levels.ts
src/gpu/origins.ts
src/gpu/strays.ts
src/gpu/timings.ts
src/gpu/twins.ts

<!-- done: 7 findings, files read: 6 -->
