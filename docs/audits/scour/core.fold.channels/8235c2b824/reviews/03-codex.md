## Fade at rest can remove a voice that is still adding to another voice
- where: src/engine/fold/fold.ts:37 (restsAt)
- scenario: Give x the channel sum({ bounds: [1, 10] }). Keep one voice contributing 4 and request a fade at rest on a voice still contributing 1. The contribution check compares the second voice's raw 1 with the clamped empty-pose value 1, so it retires the voice and shows 4 while the second voice still has an additive contribution that would show 5.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: the contribution check uses the clamped pose neutral
- confidence: sure

## A reused output can supply a phantom contribution from its prototype
- where: src/engine/fold/fold.ts:320 (foldWith)
- scenario: Use the supported pair channel vec([sum(), last<number>()]) and pass an output whose prototype supplies pair: [10, 20], such as an output class with a prototype getter for its default pair. With no active voice, the returned output still reads [10, 20] despite the absence contract. With a writable inherited pair, the first contribution [2, 30] can also merge against [10, 20] and yield [12, 30] instead of [2, 30].
- evidence: read
- severity: low
- size: design
- cause: resetting only own fields while folding and returning inherited values
- confidence: sure

## An existing mix keeps using stock addition after its channel merge changes
- where: src/engine/fold/fold.ts:169 (apply)
- scenario: Construct a mix with lanes disabled and a sum() channel, then set channel.merge = Math.max before cueing two full-weight voices contributing 2 and 3. The mix's cached scalar op gives 5, while standalone fold with the same kit and a mix constructed after the customization both give 3.
- evidence: read
- severity: low
- fix: src/engine/mix/mixer.ts, src/engine/fold/channels.ts
- size: design
- cause: scalar arithmetic is cached before the mutable callbacks are used
- confidence: sure

## GPU keys treat a vector's customized member interpolation as stock
- where: src/engine/fold/channels.ts:196 (hasStockLerp)
- scenario: Build vec(2, axis) from sum(), then replace axis.lerp with (a, b, u) => a + (b - a) * u * u, as in test/engine/lanes/fill-edges.test.ts. Keys from [0, 0] to [8, 8] evaluate to [2, 2] halfway on the CPU. The stock check still accepts the outer lerp for GPU packing because its identity is unchanged, so GPU keys interpolate linearly and give [4, 4].
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: stock interpolation detection ignores the member callbacks
- confidence: sure

## A copied class-instance rest makes an idle mix report it is active
- where: src/engine/fold/fold.ts:39 (restsAt)
- scenario: Define a numeric Value class and a custom channel resting at new Value(0), with copy(v) returning new Value(v.amount) as documented for an in-place fold. With no voices, atRest(subject) folds a fresh copy of the rest and returns false. The copied object fails the identity check and the field comparison rejects class instances.
- evidence: read
- severity: low
- fix: src/engine/fold/rest-equality.ts, src/types/channel.ts
- size: design
- cause: rest equality cannot recognize the channel's own copies of opaque values
- confidence: sure

## Files read

src/engine/fold/channels.ts
src/engine/fold/fold.ts

<!-- done: 5 findings, files read: 2 -->
