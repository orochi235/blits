## Dropping a subject leaves its old answers available to CPU probes
- where: src/gpu/answers.ts:73 (Answers.forget)
- scenario: Fold a registered subject while its target predicate returns false, change the predicate's backing data, drop the subject, then probe it on the CPU before another GPU fold. The old voice.asked hook still returns false even though the drop should make the probe ask the predicate afresh.
- evidence: read
- severity: medium
- size: function
- cause: invalidation deletes the table cache entry but leaves the installed hook reading the old table
- confidence: sure

## Closing the GPU side leaves CPU answer hooks active
- where: src/gpu/met.ts:64 (Met.close)
- scenario: Fold a registered subject with a target predicate, close the GPU side, then change the predicate's backing data and drop and probe the subject. The drop no longer has a GPU invalidation hook and the CPU probe still reads the old target answer. The installed voice hook also retains its registration map and arrays after teardown.
- evidence: read
- severity: medium
- fix: src/gpu/answers.ts, src/gpu/side.ts
- size: design
- cause: teardown removes mixer hooks without removing the answer hooks on voices
- confidence: sure

## A replacement registration makes previously unfolded subjects look met
- where: src/gpu/met.ts:38 (Met constructor)
- scenario: Fold an unnamed staggered voice with only subject A registered. Register subject B and change B's voice timing before folding or probing B. The hook combines the old voice mark with the new index, asks B's delay, and reports B as already met, so timing can be anchored to a meeting B never had.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: the fold mark does not identify which subjects the fold covered
- confidence: sure

## Two antipodal role members can fold to different angles on CPU and GPU
- where: src/gpu/eligible.ts:180 (meanTurns)
- scenario: In a 360-degree angle channel, cue one role member at 0 degrees with weight 0.25, then another at 180 degrees with weight 0.75. The CPU mean unwraps around the dominant 180-degree direction and folds to 135 degrees. The GPU takes the negative half-turn from the first member and folds to -135 degrees. The guard admits the role because it has only two members.
- evidence: read
- severity: medium
- size: line
- cause: the two-member shortcut assumes both algorithms pick the same arc at a half-turn tie
- confidence: sure

## Filtering out a CPU-only role member can reorder GPU layers
- where: src/gpu/eligible.ts:150 (eligibility)
- scenario: Cue a visible CPU-only voice writing a separate channel in role R, then a blue layer outside R, then a red layer in R. The CPU places R at the first voice and folds red before blue. The GPU excludes that first voice and places R at red, after blue, so the layer stack for the GPU channel has the reverse order.
- evidence: read
- severity: medium
- size: function
- cause: GPU eligibility filters by channel writes without preserving members that establish role order
- confidence: sure

## Buffer accounting rejects unrelated channels using space already freed
- where: src/gpu/eligible.ts:208 (within)
- scenario: With room for 100 floats, three voices in order need 60 for x, 50 for x, and 60 for y. The second voice sends x to the CPU, but the first voice's 60 floats are still counted when checking y. Both channels fall back even though y alone fits.
- evidence: read
- severity: low
- size: function
- cause: buffer totals still include voices whose last GPU channel was removed
- confidence: sure

## Re-registering a dropped subject restores its old meeting before a fold
- where: src/gpu/met.ts:60 (Met.clear)
- scenario: Fold a motion voice, drop a reached subject, and register a list that includes it again before the next fold. An untimed motion change now gets a voice time from the old fold because re-registration erased the drop but kept the mark. It should wait for a new meeting.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: registration clears drop tombstones without invalidating the fold marks they mask
- confidence: sure

## Finite JavaScript delays can become infinite GPU delays
- where: src/gpu/eligible.ts:101 (why)
- scenario: Give an indefinitely looping voice a stagger of -1e40. The delay is finite in JavaScript and a named voice passes the eligibility check. Upload converts the delay to -Infinity, so the kernel's clock gets infinite elapsed time and its phase arithmetic produces NaN instead of the CPU's finite clock result.
- evidence: read
- severity: low
- size: line
- cause: validating delay finiteness before narrowing to the GPU's float format
- confidence: sure

## Motion changes can commit at a weight that the GPU rounds to zero
- where: src/gpu/unread.ts:38 (unreadOf)
- scenario: Play a GPU motion voice at weight 1e-46 and make an untimed retarget once it has started. The host-side check sees a positive weight and commits the change, but the table stores that weight as zero and the kernel skips the row. If the weight is raised later, the retarget has already advanced from the earlier frame instead of starting at the first visible read.
- evidence: read
- severity: low
- fix: src/gpu/table.ts, src/gpu/row-clock.ts
- size: function
- cause: the unread check tests double-precision weights before the kernel's float conversion
- confidence: sure

## Files read

src/gpu/answers.ts
src/gpu/eligible.ts
src/gpu/met.ts
src/gpu/unread.ts

<!-- done: 9 findings, files read: 4 -->
