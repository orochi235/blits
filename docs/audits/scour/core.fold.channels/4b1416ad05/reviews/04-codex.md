## A nonnumeric mean can be constructed without the interpolation it requires
- where: src/engine/fold/mean.ts:30 (mean)
- scenario: Use `mean<string>({})` for an optional label and fold two equally weighted voices writing "left" and "right". The call typechecks, and the numeric fallback returns the string "leftNaN". The options for a string mean should require its interpolation callback.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: generic overload permits missing lerp
- confidence: sure

## A mean can omit a field the pose type says is required
- where: src/engine/fold/mean.ts:29 (mean)
- scenario: Build `kit<{ target: number }>({ target: mean() })` and read the pose before any voice writes target. The kit typechecks and the pose omits target, so a caller using the declared number can throw on `pose.target.toFixed()`. The kit should require an optional field for this rest-less channel.
- evidence: read
- severity: medium
- fix: src/types/channel.ts
- size: design
- cause: rest-less mean has no marker in its return type
- confidence: sure

## A custom mean can return a shared interpolation buffer as the pose's own value
- where: src/engine/fold/mean.ts:86 (foldMean)
- scenario: A vector mean's custom lerp fills and returns one reusable number array distinct from both arguments. Keep the pose from one public `fold` call and fold another pair of vectors. The second call overwrites the value in the first pose because foldMean only copies the result when it equals the incoming contribution. Copy the interpolation result unless it is already owned by the pose.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: ownership inferred from identity with one argument
- confidence: sure

## Replacing a mean's interpolation can turn averaging into last-writer wins
- where: src/engine/fold/mean.ts:49 (isMean)
- scenario: Construct `mean()`, then set its writable `lerp` to a wrapper around the original before making the kit, as the channel tests do for a vector lerp. Two contributions of 0 and 8 at equal weights now yield 8 even when the wrapper returns exactly the original result. The mean should still dispatch through its current lerp. If the same wrapper is installed after mix construction, the mix still averages because it cached the classification, while standalone `fold` switches to last-writer wins.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: mean registration tied to function identity
- confidence: sure

## Reading an unprobed child can use an owner's old level after it changes
- where: src/engine/fold/weigh.ts:368 (ownerBaseAhead)
- scenario: Give an owner `level(0.25)` as its weight and sample one child for a subject. Set the level to 0.75 without syncing again, then explicitly read another, unprobed child for that subject through `handle.read(subject, 0)`. A function patch whose velocity uses `setting.weight` reads 0.25 from the owner's cached phase. A regular fold's ownerBase checks the reported input revision and reads 0.75 in the same frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: read-ahead owner cache ignores input revisions
- confidence: sure

## Retrying a patch after its sample throws loses the step's frame gap
- where: src/engine/fold/weigh.ts:64 (prime)
- scenario: Probe a patch with `step` at 0 and 16 ms. Let the step at 16 succeed and let `at` throw once. Retry the probe without moving the clock. The step has advanced `held.stepped` to 16, but the failed sample has not advanced `held.probed`. Prime overwrites `steppedFrom` and the retry's weight signal and `at` receive `dt = 0` instead of 16. Retrying should preserve the original gap without stepping twice.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: step completion and sample completion use different markers
- confidence: sure

## A customized stock numeric channel still passes compatibility as the stock rule
- where: src/engine/fold/channels.ts:335 (numberChannel)
- scenario: Set `merge = Math.max` on a channel made by `sum()`, as in the channel tests' customized axis. Use it in a patch's kit and cue that patch on a mix with a separate, unmodified `sum()`. Both still advertise the same kind. The cue accepts them and two contributions of 2 and 4 give 6 under the mix's addition rule, though the patch declared that they merge to 4. Distinct channels with different arithmetic should fail the kind check.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: compatibility name survives replacement of stock callbacks
- confidence: sure

## Pull cannot write a fixed-width array from a custom mean
- where: src/engine/fold/mean.ts:34 (mean)
- scenario: Use `mean<[number, number]>({ lerp })` for an optional two-number target with whole-vector interpolation. Probe gives the pair, but pull into a two-element Float64Array for one subject throws that the target is read as a number. The channel records no width, and the scalar-member form of vec cannot declare a width while preserving whole-vector interpolation.
- evidence: read
- severity: medium
- fix: src/engine/fold/channels.ts, src/engine/lanes/pull/layout.ts
- size: design
- cause: rest-less custom array means cannot declare stored width
- confidence: sure

## Files read

src/engine/fold/channels.ts
src/engine/fold/mean.ts
src/engine/fold/weigh.ts

<!-- done: 8 findings, files read: 3 -->
