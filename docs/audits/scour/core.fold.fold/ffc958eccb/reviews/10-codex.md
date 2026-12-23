## A live replacement channel exposes the patch's plain object
- where: src/engine/fold/fold.ts:212 (apply), src/engine/fold/fold.ts:121 (merged)
- scenario: Cue a `last<{ color: string }>()` channel whose patch returns a retained style record. After probing, change `pose.style.color`. The live fold publishes the original record through `first`, so editing the pose edits the patch's style and affects subsequent reads. This also happens after a second replacement wins through `merged`. The patch-library copy table promises a copy of plain pose values, and the standalone fold copies this value.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: the fold's publication helper copies indexed values only
- confidence: sure

## Reusing an output array can overwrite another channel's previous value
- where: src/engine/fold/blank.ts:98 (exclusiveArray), src/engine/fold/blank.ts:130 (createExclusive)
- scenario: Use a stock two-axis vector channel `point` and a custom `Channel<number | number[]>` named `payload` whose rest is 0. Give `probe(subject, out)` an output object with both fields pointing to the same previous point. The reuse check excludes `payload` based on its scalar rest, so resetting or folding `point` modifies the original shared array even if the caller retained it as the old payload. Both the generated and fallback checks miss the alias.
- evidence: read
- severity: low
- fix: src/engine/mix/mixer.ts
- size: line
- cause: possible output aliases are inferred from rest values
- confidence: sure

## Rest comparison ignores whether two fields share one object
- where: src/engine/fold/rest-equality.ts:25 (near), src/engine/fold/rest-equality.ts:95 (visited)
- scenario: A custom layout channel rests with `start` and `end` pointing to the same point record. Cue a value where they are two independent point records at the same coordinates. The built-in comparison reports rest, although editing either endpoint of the folded layout now leaves the other endpoint in place. Both graphs use ordinary copyable records, and copying preserves their alias structure.
- evidence: read
- severity: low
- fix: src/engine/fold/rest-equality.ts
- size: function
- cause: memoized pairs permit many-to-one object correspondences
- confidence: sure

## Bounding a plain bigint array changes its element type
- where: src/engine/fold/typed-bounds.ts:58 (clampIndexed)
- scenario: Define a custom `Channel<bigint[]>` for counts with bounds `[0, 100]`, rest `[0n]`, and merge and scale returning bigint arrays. A contribution of `[101n]` compares against the numeric upper bound successfully, but clamping writes `100` into the pose, which is typed as `bigint[]`. A caller adding `1n` to the returned count throws. The same bounded counts in a BigInt64Array retain their element type.
- evidence: read
- severity: low
- fix:
- size: function
- cause: bigint endpoint handling depends on the typed-array brand
- confidence: sure

## Files read

src/engine/fold/blank.ts
src/engine/fold/fold.ts
src/engine/fold/rest-equality.ts
src/engine/fold/stack.ts
src/engine/fold/step-sends.ts
src/engine/fold/typed-bounds.ts

<!-- done: 4 findings, files read: 6 -->
