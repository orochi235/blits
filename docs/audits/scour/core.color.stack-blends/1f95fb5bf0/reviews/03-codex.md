## Hard mix turns on zero-backdrop channels before the layer reaches full intensity
- where: src/values/color/oklab.ts:90 (clippedOf)
- scenario: In the Threshold Wipe example, choose Diagonal and Hard Mix and scrub to phase 0.4998. The darkest corner has zero green and blue, and the gray layer's linear intensity is about 0.999999605. The conversion replaces it with 1, so both channels flip to white even though their sums are below the documented threshold of 1. They should stay off until the sweep reaches its peak.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: endpoint correction also snaps genuinely sub-white input
- confidence: sure

## Files read

src/values/color/oklab.ts
src/values/color/stack-blends.ts

<!-- done: 1 findings, files read: 2 -->
