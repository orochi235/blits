## Nesting a heading inside a vec changes how its role blends
- where: src/engine/fold/vec/axes.ts:261 (resolveMembers)
- scenario: Cue three equal alternatives at headings 120°, 240°, and 0° on `vec([sum(), vec([angle(), sum()])])`, in that order. The nested heading reaches 120° through successive lerps. On the equivalent flat channel `vec([sum(), angle(), sum()])` the directions cancel, so the average of the signed headings is 0°. The nested heading should use the same order-independent rule.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/axes.ts
- size: function
- cause: wide role resolution only applies circular means to immediate scalar members
- confidence: sure

## A role throws when a vec combines a heading with a rest-less member
- where: src/engine/fold/vec/axes.ts:174 (resolve)
- scenario: Cue a keys patch writing [90, 2] in a role on `vec([angle(), last<number>()])`. The angle sends the channel to the all-at-once resolver, which reads `channel.rest.length` even though the second member made the whole vec rest-less. The wide variant `vec([angle(), vec(2, last<number>())])` fails the same way in `resolveMembers`. Probing should resolve and gate the replacement value as it does for other rest-less role channels.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/axes.ts, src/engine/fold/roles/role.ts
- size: design
- cause: circular role dispatch assumes the vec has both a rest and a scale
- confidence: sure

## A quaternion's position in a vec changes when the straight coordinates snap
- where: src/engine/fold/vec/memberspace.ts:91 (spaceOfMembers)
- scenario: Start a spring on `vec([sum(), quat(), sum()])` with straight offsets 0.05 and 1, an idle quaternion, zero velocity, and `settle: 0.1` with the default axis mode. At release the first coordinate snaps to its goal because its one-axis stretch passes settle, while the second coordinate is still moving. Move the quaternion to the end and keep the same physical start and target. The straight coordinates now share one stretch and the first stays at its starting value. The vec's straight coordinates should follow the same axis thresholds regardless of member layout.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/memberspace.ts
- size: function
- cause: adjacent straight axes share a snap decision while separated straight axes snap independently
- confidence: sure

## A compact ink contribution absorbs the scalar member that follows it
- where: src/engine/fold/vec/vecwide.ts:168 (vecWide)
- scenario: Make `vec([ink(), sum()])` and fold the ordinary member values laid end to end, `[...oklab(0xff0000), 2]`. The five-number slice given to ink consumes the scalar 2 as coverage, and the sum axis receives its rest 0. Putting ink last accepts the same compact color contribution and keeps the scalar. Callers need either a representation that preserves both member values or an explicit rejection of ambiguous compact layouts.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/vecwide.ts, src/engine/fold/vec/member-value.ts, src/engine/fold/vec/vec.ts
- size: design
- cause: fixed storage offsets are also used to decode variable-width member values
- confidence: sure

## A five-axis ink member loses its hue motion inside a vec
- where: src/engine/fold/vec/memberspace.ts:37 (spaceOfMembers)
- scenario: Tween `vec([sum(), ink()])` between two opaque, equal-chroma colors with opposite hues, using the five-number values produced by the ink channel's scale method. The ink space reports four axes, so the vec drops it and linearly interpolates the stored numbers. At the midpoint the hue components cancel and the color renders gray. The ink contract and the vec motion contract call for travel around the hue at retained chroma.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/memberspace.ts, src/values/motion/laws/spaces.ts, src/values/color/lch.ts, test/engine/fold/vec-members.test.ts
- size: design
- cause: structured space dispatch requires the solver width to equal the member's stored width
- confidence: sure

## Length settling applies a separate threshold to each rotation member
- where: src/engine/fold/vec/memberspace.ts:92 (spaceOfMembers)
- scenario: Start a spring on `vec([quat(), quat()])` with each rotation 0.18 radians from its goal, no initial velocity, and `settleBy: 'length', settle: 0.2`. Each rotation's own distance passes, so the vec lands immediately. The two distances have a combined length of about 0.255 in the solver coordinates, above the documented one-length threshold for the whole value.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/memberspace.ts, src/values/motion/laws/spaces.ts, src/values/geometry/sphere.ts
- size: design
- cause: structured member solves finalize independently before vec-level settling
- confidence: sure

## Files read

src/engine/fold/vec/axes.ts
src/engine/fold/vec/members.ts
src/engine/fold/vec/memberspace.ts
src/engine/fold/vec/vec.ts
src/engine/fold/vec/vecwide.ts

<!-- done: 6 findings, files read: 5 -->
