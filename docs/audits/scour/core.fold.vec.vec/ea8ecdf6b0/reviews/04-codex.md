## Packing a widthless array mean passes the array channel a scalar
- where: src/engine/fold/vec/vec.ts:208 (vec)
- scenario: Define `mean<[number, number]>({ lerp: (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u] })` using the documented array mean options, then pack it with `mean()`. The type exposes a three-number vector, but without a registered width the constructor picks the scalar path and counts two members as two axes. Interpolating [2, 4, 6] and [4, 6, 8] at half weight passes 2 and 4 to the array callback and returns a two-element array containing [NaN, NaN] and 5. The packing API should require a declared width for this member, as it already does for array replacements.
- evidence: read
- severity: medium
- fix: src/engine/fold/mean.ts
- size: design
- cause: widthless array means are accepted as packable members
- confidence: sure

## A packed custom fold without a copier gets the same accumulator on later calls
- where: src/engine/fold/vec/vecwide.ts:175 (vecWide)
- scenario: Pack a two-number custom channel with a rest, scale, and in-place fold beside a scalar. Use the default array copying allowed by Channel.copy, and have the fold attach per-call bookkeeping in a WeakMap keyed by the accumulator. Fold into two different fresh outer arrays in succession. Both calls pass the same p.a to the member fold, so the second call sees bookkeeping from the first despite the vec contract limiting that state to one fold call. The explicit axis-weight path allocates a fresh member accumulator.
- evidence: read
- severity: medium
- fix: none
- size: line
- cause: reusable scratch doubles as the observable accumulator for a custom fold
- confidence: sure

## Files read

src/engine/fold/vec/vec.ts
src/engine/fold/vec/vecwide.ts

<!-- done: 2 findings, files read: 2 -->
