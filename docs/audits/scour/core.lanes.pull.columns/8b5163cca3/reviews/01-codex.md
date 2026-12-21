## An empty column can disable pull history by appearing to overlap another column
- where: src/engine/lanes/pull/layout.ts:81 (overlaps)
- scenario: Extend the zero-width column pull in test/engine/lanes/pull/history.test.ts by using a zero-length view at byte offset 8 inside the two-element scalar column's buffer. Both strict inequalities succeed even though the empty column writes no bytes. pullBatch then suppresses trail.record for the entire batch, so a later from-current cue can lose the scalar pull sample that the identical pull with a separately allocated empty column retains.
- evidence: read
- severity: low
- size: line
- cause: overlap predicate assumes both ranges have positive width
- confidence: sure

## Lane roles ignore custom interpolators on stock numeric channels
- where: src/engine/lanes/pull/gather.ts:126 (gatherScalar), src/engine/lanes/pull/gather.ts:171 (gatherInto)
- scenario: Customize sum().lerp to interpolate with u * u, as in test/engine/fold/channels.test.ts. Cue two looping keys voices with constant deltas 0 and 8 and equal weight 0.5 in the same role over multiple subjects. The general role path calls the supplied lerp at u = 0.5 and folds 2 at total weight 1. The lane role uses lerpNumber and folds 4. The same discrepancy affects vec(2, axis) when the scalar member's lerp is customized after constructing the vector, as in test/engine/lanes/fill-edges.test.ts, because gatherStraight also interpolates the axes itself.
- evidence: read
- severity: medium
- size: function
- cause: role travel selects linear interpolation from fold arithmetic
- confidence: sure

## Files read

src/engine/lanes/pull/columns.ts
src/engine/lanes/pull/gather.ts
src/engine/lanes/pull/layout.ts

<!-- done: 2 findings, files read: 3 -->
