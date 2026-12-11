## The easeInBounce fit can reverse a subject's incoming velocity at a retarget
- where: src/values/motion/easing/penner.ts:789 (penner.easeInBounce)
- scenario: Retarget a numeric `keys` cue with `from: 'current'` while the subject moves toward the target at 0.1 units/ms. Put the next key 1,000 units ahead at 500 ms with `easeInBounce`. The first fitted segment has slope `0.006782 / 0.011258`, or about 0.6024. The start table at line 1121 supplies the reference slope 0.6875 to the retarget bend, which subtracts too much. The subject leaves at about −0.070 units/ms and is about 0.065 units behind its starting position after 1 ms. It should leave at the incoming velocity of +0.1 units/ms. Other finite-slope fits, such as `easeOutElastic`, also change the incoming velocity when their fitted slope differs from the reference.
- evidence: read
- severity: medium
- fix: scripts/penner/fit.mjs
- size: function
- cause: fits do not preserve the finite start derivatives used by retarget correction
- confidence: sure

## Files read

src/values/motion/easing/penner.ts

<!-- done: 1 findings, files read: 1 -->
