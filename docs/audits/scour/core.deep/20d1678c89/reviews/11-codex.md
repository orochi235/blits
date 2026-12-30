## Fresh pooled Buffer samples can fail the replay check despite returning the same bytes
- where: src/testing/deep.ts:331 (equal)
- scenario: A Node patch returns two small Buffers made with Buffer.from on each call to at(), both filled with the same bytes on both replays. Node can put all four allocations in the same slab at different offsets. Each delta then has two views on one backing allocation, so the checker requires their absolute slab offsets to match across replays and reports a different delta. Returning the same bytes in the same arrangement should pass even when the allocator places the pair elsewhere in the slab and the delta does not return the slab itself.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: absolute backing offsets treated as sample data
- confidence: sure

## Snapshotting small views retains full copies of large backing buffers
- where: src/testing/deep.ts:182 (shellOf)
- scenario: A finite patch returns a small typed-array subarray of a long-lived raster or sample bank at each phase. The view is the only reference to that backing buffer in the delta. checkPatch snapshots the sampled deltas for both runs and keeps them through comparison. Each snapshot allocates and copies the entire backing buffer before creating its view, so a bank of a few hundred megabytes can turn one check into several gigabytes of retained copies even though the checker compares only a few bytes per sample. Memory for a lone view should scale with its viewed bytes when no other reference in the snapshot needs the backing data.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: view snapshot eagerly copies whole backing allocation
- confidence: sure

## Files read

src/nest.ts
src/refuse.ts
src/shared.ts
src/testing/deep.ts
src/warn.ts

<!-- done: 2 findings, files read: 5 -->
