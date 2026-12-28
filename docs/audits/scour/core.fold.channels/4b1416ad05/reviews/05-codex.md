## A nonnumeric mean can be constructed without an interpolator
- where: src/engine/fold/mean.ts:30 (mean)
- scenario: Make an optional string channel with `mean<string>({})` and cue two voices of equal weight writing "left" and "right". The kit typechecks and the first voice alone yields its string. The second invokes numeric interpolation at 0.5 and yields "leftNaN". The factory should require a string interpolator in this call.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: generic overload makes lerp optional
- confidence: sure

## A mean can expose an array owned by its interpolator
- where: src/engine/fold/mean.ts:86 (foldMean)
- scenario: Use an optional two-number goal channel with a custom mean interpolator that writes into one reusable tuple and returns it. Fold two voices for subject A into an output, then fold them for subject B with a different goal into a separate output. A's goal changes to B's because the second contribution stores the interpolator's tuple directly. Each output should own its array, as it does after the first contribution.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: copy check only recognizes the incoming contribution
- confidence: sure

## Replacing a mean's interpolator changes the fold depending on when the mix was created
- where: src/engine/fold/mean.ts:49 (isMean)
- scenario: Create `const aim = mean()` and a mix using it for an optional goal. Assign a custom numeric interpolator to `aim.lerp`, then create a second mix with the same kit. Cue equal-weight goals 10 and 30 on both. The first mix cached its mean flag and interpolates to 20 with a linear replacement interpolator, while the second sees the changed function identity and chooses the last contribution, 30. Changing interpolation should preserve the mean fold, and two mixes using the same channel should agree.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: mean identity tied to lerp identity and cached at mix creation
- confidence: sure

## Reading an unprobed child can reuse an owner's weight after a reported input change
- where: src/engine/fold/weigh.ts:368 (ownerBaseAhead)
- scenario: Give a live owner a `level(0.25)` weight and probe a child for a subject. In the same frame, set the level to 0.75 and cue another child of that owner for the same subject. Give the new child a function patch that returns its setting's weight and supplies a velocity. Its explicit-time `read(subject, 0)` before the first probe gets 0.25 from the cached owner phase. A probe at that time recomputes the owner from the reported input change and gives 0.75. The early read should use the same owner weight.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: ahead cache lookup omits the reported-input stamp
- confidence: sure

## An early read overstates a subject fade started during fade-in
- where: src/engine/fold/weigh.ts:356 (weightAhead)
- scenario: At t=0 cue a 1,000 ms stateless function patch that returns its setting's weight and supplies a velocity, with a linear 200 ms fade-in. At t=50 start a 200 ms fade for one still-unprobed subject. At t=100, `read(subject, 100)` gives 0.375, then a probe gives that voice weight 0.1875. The early path knows when the subject started showing, but its parting calculation has no subject record and therefore uses the current fade-in factor of 0.5 instead of holding the factor at 0.25 as of t=50.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: parting requires a live record to recover the fade-in origin
- confidence: sure

## Files read

src/engine/fold/channels.ts
src/engine/fold/mean.ts
src/engine/fold/weigh.ts

<!-- done: 5 findings, files read: 3 -->
