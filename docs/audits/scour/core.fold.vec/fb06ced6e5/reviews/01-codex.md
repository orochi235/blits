## A one-element array member is passed to its channel as a scalar
- where: src/engine/fold/vec/vec.ts:163 (vec)
- scenario: `vec([vec(1, sum()), sum()])` should have rest `[0, 0]` and merge `[2, 3]` with `[4, 5]` to give `[6, 8]`. The outer constructor uses the scalar path because the first member is one axis wide. It stores the inner rest array in the first slot, and the inner merge receives scalar inputs, reads missing index 0 from each, and returns `[0]` into that slot.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/vecwide.ts, src/engine/fold/vec/members.ts, src/engine/fold/vec/axes.ts
- size: design
- cause: scalar shape inferred from width
- confidence: sure

## A rest-less vector loses its width when composed
- where: src/engine/fold/vec/vec.ts:34 (vecOf)
- scenario: `vec([vec(2, last<number>()), sum()])` should have three axes. The inner vector has no rest and records no width, so the outer vector counts it as one scalar. Merging `[1, 2, 3]` with `[4, 5, 6]` produces `[[0, 0], 7]` instead of `[4, 5, 9]`.
- evidence: read
- severity: medium
- size: function
- cause: constructed vector width is not registered
- confidence: sure

## A mixed-arithmetic vector loses circular averaging in roles
- where: src/engine/fold/vec/axes.ts:55 (turnOf)
- scenario: Three equally weighted members of one role write headings 0°, 120° and 240° into `vec([mul(), angle()])`. The directions cancel, so the angle role's mean falls back to averaging 0°, 120° and −120°, yielding 0°. The vector has numeric op `own` with no numeric turns, so `turnOf` returns zero and the role interpolates in order to 0° for that order, but to 120° for the order 120°, 240°, 0°.
- evidence: read
- severity: medium
- size: function
- cause: role dispatch ignores member turns
- confidence: sure

## Axis-weighted roles interpolate a heading sequentially when a quaternion shares the vector
- where: src/engine/fold/vec/axes.ts:241 (resolveMembers)
- scenario: Three equally weighted role alternatives write headings 120°, 240° and 0° in that order on `vec([angle(), quat()])`. Supplying all-one axis weights selects the wide resolver, which uses successive angle lerps and gives 120°. The direction vectors cancel, so the angle role's mean should fall back to averaging the headings around zero and yield 0°, with the quaternion alternatives still interpolated as whole rotations.
- evidence: read
- severity: medium
- size: function
- cause: wide role resolver does not distinguish angle members
- confidence: sure

## A composed motion applies the length threshold separately to each stretch
- where: src/engine/fold/vec/memberspace.ts:55 (spaceOfMembers)
- scenario: Start a spring on `vec([sum(), quat(), sum()])` with `settleBy: 'length'` and `settle: 0.1`. At zero speed, 0.08 units from the goal on each straight axis and already at the target rotation, all three stretches report landed and snap. The combined straight-axis distance is about 0.113, so the documented length threshold should keep the spring moving at that point.
- evidence: read
- severity: medium
- size: design
- cause: independent settle checks replace the whole-vector threshold
- confidence: sure

## A nested angle takes the long route in a motion
- where: src/engine/fold/vec/members.ts:126 (memberTurns)
- scenario: Tween `vec([sum(), vec([angle(), sum()])])` from `[0, 350, 0]` to `[0, 10, 0]`. The outer member table exposes no turn for the nested angle, so the tween's target remains 10° and the heading is 180° halfway through a linear tween. The short route passes through 360° halfway through.
- evidence: read
- severity: medium
- size: function
- cause: turn discovery stops at immediate scalar members
- confidence: sure

## Replacing a motion on a nested quaternion sums its component rates
- where: src/engine/fold/vec/members.ts:114 (rotationsOf)
- scenario: Two tagged motions on `vec([sum(), vec([quat(), sum()])])` carry the same physical rotation and angular velocity using opposite quaternion signs. A replacement should inherit the sum of both angular velocities. The outer vector reports no quaternion offset, so the equal and opposite quaternion derivatives are added as ordinary components and cancel.
- evidence: read
- severity: medium
- size: function
- cause: rotation offset discovery skips composite members
- confidence: sure

## Rest checks miss equivalent rotations and angles inside nested vectors
- where: src/engine/fold/vec/members.ts:77 (restsIn)
- scenario: A channel `vec([sum(), vec([angle(), quat()])])` receives `[0, 360, 0, 0, 0, -1]`. It is physically at rest, but the nested member is checked by ordinary component equality, so the mix's rest check rejects it.
- evidence: read
- severity: low
- size: function
- cause: rest comparison skips nested member arithmetic
- confidence: sure

## A zero-width member can hide a wide member from axis folding
- where: src/engine/fold/vec/members.ts:27 (isWide)
- scenario: Give `vec([vec(0, sum()), vec(2, sum())])` axis weights `[0.5, 0.5]`. The two members occupy two axes overall, so `isWide` returns false and weighted folding asks `axisAt` for scalar channels that `vecWide` never registered. Reading the missing channel's scale throws instead of folding the two-axis member at half weight.
- evidence: read
- severity: low
- size: line
- cause: comparing total width with member count
- confidence: sure

## Reentering vector arithmetic during a member callback overwrites its input
- where: src/engine/fold/vec/vecwide.ts:100 (lerpTo)
- scenario: A two-number custom member's `lerp` computes an interpolation after it calls `merge` on the same outer vector with other operands. The nested merge refills the same member buffers the outer interpolation received, so it interpolates between the merge operands instead of its own inputs.
- evidence: read
- severity: low
- size: design
- cause: member scratch shared across active calls
- confidence: sure

## Files read

src/engine/fold/vec/axes.ts
src/engine/fold/vec/members.ts
src/engine/fold/vec/memberspace.ts
src/engine/fold/vec/vec.ts
src/engine/fold/vec/vecwide.ts

<!-- done: 10 findings, files read: 5 -->
