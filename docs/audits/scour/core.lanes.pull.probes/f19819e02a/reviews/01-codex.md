## A bounded role member anchors the role before its subject starts
- where: src/engine/lanes/pull/gather.ts:69 (gatherRole)
- scenario: Cue quaternion keys A, B, and C over the same two subjects, with A and C in one role and B between them. Give A a subject stagger that still has the first subject waiting, and put that subject outside A's bound. Once the subjects are on lanes, A's outside-bound branch makes it the role's first member before checking its elapsed time. C therefore folds before B. The general path checks the subject's start before returning a zero-weight role delta for a bounded member, so C folds after B. With B and C rotating about different axes, the orientations differ.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts
- size: function
- cause: role placement precedes the subject's elapsed-time check
- confidence: sure

## Lanes clip a heading vector's ordered color between role members
- where: src/engine/lanes/pull/gather.ts:157 (gatherInto)
- scenario: Use `vec([angle(), color(hardLight())])` and three equally weighted keys in one role over two subjects. Use the blue, green, and gray stops from the ordered-vector role test, each padded to the full stored width as in that test. On lanes, the second member sends the blue–green midpoint through the vector's ordinary lerp, which lays it into a stack and clips its out-of-gamut RGB. The third member then blends with that clipped color. The general path resolves the heading separately and uses the ordered channel's role travel for the color member, retaining the original OKLab midpoint until the final fold. The same role gives different colors before and after its subjects move onto lanes.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/first.ts, src/values/geometry/turns.ts
- size: design
- cause: vector lerp clips ordered role intermediates
- confidence: sure

## Files read

src/engine/lanes/pull/copyout.ts
src/engine/lanes/pull/gather.ts
src/engine/lanes/pull/probes.ts
src/engine/lanes/pull/sample.ts
src/engine/lanes/pull/written.ts

<!-- done: 2 findings, files read: 5 -->

