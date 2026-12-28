## A nonnumeric mean can be constructed without an interpolator
- where: src/engine/fold/mean.ts:30 (mean)
- scenario: Create `mean<string>({})` for an optional string field and fold equal-weight contributions "left" and "right". The call typechecks and advertises a string channel, but the numeric fallback subtracts the strings and writes "leftNaN". The constructor type should require an interpolator for a string mean.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: generic overload makes the required interpolator optional
- confidence: sure

## A mean can publish and mutate the interpolator's reusable result
- where: src/engine/fold/mean.ts:84 (foldMean)
- scenario: Use a custom array mean whose lerp writes two coordinates into one reusable scratch array and returns it. Fold two contributions and retain the pose, then fold another pair. The first pose now contains the second fold's coordinates because both poses received the scratch array. The result should be owned by each pose, as it is for a channel merge.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: only the incoming contribution is checked for aliasing
- confidence: sure

## A mix and a standalone fold disagree after a mean's lerp is replaced
- where: src/engine/fold/mean.ts:49 (isMean)
- scenario: Create a mix with a numeric mean channel, then replace that channel's lerp with another linear function. Give it two equal-weight contributions of 10 and 20. The existing mix uses its cached mean classification and gives 15. A standalone fold using the same kit classifies the channel as a replacement and gives 20. Replacing interpolation should preserve the mean fold on both paths.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/engine/fold/fold.ts, src/engine/fold/roles/roles.ts
- size: design
- cause: mean classification depends on lerp identity and is cached by mixes
- confidence: sure

## A required pose field can use a mean that omits it
- where: src/engine/fold/mean.ts:29 (mean)
- scenario: Declare `type Pose = { aim: number }` and build `mix(kit<Pose>({ aim: mean() }))`. Reading `mix.pose().aim.toFixed(2)` typechecks and throws before any voice writes aim, because the mean has no rest and the pose omits the field. The kit should require an optional field for a mean, as it does for a rest-less `last()`.
- evidence: read
- severity: medium
- fix: src/types/channel.ts, src/engine/fold/vec/vec.ts
- size: design
- cause: mean's return type carries no rest-less channel marker
- confidence: sure

## An unread child can sample an owner's stale input weight
- where: src/engine/fold/weigh.ts:368 (ownerBaseAhead)
- scenario: With lanes off, give an owner a `level(1)` weight and two active children. Let the first child's patch throw on the first probe, after its owner is weighed and before the second child is sampled. Catch the error, set the level to 0, and call the second child's `read(subject, 0)`. If its function patch returns `setting.weight` as the value and declares a velocity, the read gives 1 from the owner's cached phase. The owner input reported a change, so the read should give 0, as the next probe would.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: ahead owner cache checks the frame but omits the input revision
- confidence: sure

## Files read

src/engine/fold/channels.ts
src/engine/fold/mean.ts
src/engine/fold/weigh.ts

<!-- done: 5 findings, files read: 3 -->
