## A role throws when a vector contains both a heading and a replacement member
- where: src/engine/fold/vec/axes.ts:174 (resolve)
- scenario: With lanes off, cue role alternatives on `vec([angle(), last<number>()])` with values `[350, 1]` and `[10, 2]`, then probe. The angle makes `together` select the resolver, but the replacement member means the vector has no rest. Reading `rest.length` throws before the role can produce its replacement value. The wide resolver makes the same assumption at line 243 for a vector containing a wide member.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/role.ts
- size: function
- cause: angle role dispatch assumes the vector has a rest
- confidence: sure

## Nesting heading axes changes the role blend from a circular mean to a running lerp
- where: src/engine/fold/vec/axes.ts:252 (resolveMembers)
- scenario: With lanes off, cue three equal alternatives for a role on `vec([vec(1, angle()), sum()])`, with headings 120°, 240°, and 0° in that order. The outer channel detects the turn, but the nested member has `m.turn === 0` and uses a running lerp, yielding 120°. The equivalent flat vector uses the circular mean and yields 0°.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: wide role resolver only recognizes immediate scalar angles
- confidence: sure

## A length-settled spring snaps while the combined translation and rotation are outside tolerance
- where: src/engine/fold/vec/memberspace.ts:94 (solve)
- scenario: Spring `vec([sum(), quat()])` with zero initial speed, `settleBy: 'length'`, and `settle: 0.1`. Start 0.08 units from the scalar goal and 0.08 radians from the rotation goal. Each part independently falls within 0.1 and snaps on the initial sample, even though the combined distance in the solve coordinates is about 0.113.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/spaces.ts, src/values/geometry/sphere.ts
- size: design
- cause: structured members are omitted from the joint distance and speed checks
- confidence: sure

## The position of a quaternion changes when a straight axis snaps
- where: src/engine/fold/vec/memberspace.ts:74 (solve)
- scenario: With the default axis settle rule and settle 0.1, release a spring with its rotation already at goal, its first scalar 0.08 from goal, its second scalar 0.2 from goal, and zero speed. On `vec([sum(), quat(), sum()])` the first scalar snaps on the release sample. On `vec([sum(), sum(), quat()])` the same scalar starts at 0.08 and follows the curve because the other scalar keeps their shared stretch moving. Permuting independent members should only permute the result.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: straight runs snap independently based on adjacency
- confidence: sure

## A compact ink value consumes the scalar immediately after it
- where: src/engine/fold/vec/vecwide.ts:168 (vecWide fold)
- scenario: Cue an ordinary full-weight patch writing `[...oklab(0xff0000), 2]` to `vec([ink(), sum()])`. The color reader sees five available numbers and treats 2 as ink coverage, and the following scalar reads past the end and stays 0. The color should keep coverage 1 and the scalar should be 2. Compact ink works in the trailing position, and the public number-array value type gives no indication that putting it first requires padding to its stored width.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/member-value.ts, src/engine/fold/vec/vec.ts
- size: design
- cause: compact and packed members share one flat representation with fixed offsets
- confidence: sure

## The vector overload accepts a fixed tuple replacement whose width it cannot lay out
- where: src/engine/fold/vec/members.ts:28 (arrayMember)
- scenario: Construct `vec([last<[number, number]>(), sum()])`. Its inferred value is a three-number tuple, so `merge([1, 2, 3], [4, 5, 6])` typechecks. The replacement member has no rest or recorded width, so the vector uses the narrow path and returns `[4, 7]`. The declared layout would return `[4, 5, 9]`.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/vec.ts, src/engine/fold/channels.ts
- size: design
- cause: tuple type information supplies a width that the runtime channel does not carry
- confidence: sure

## Files read

src/engine/fold/vec/axes.ts
src/engine/fold/vec/members.ts
src/engine/fold/vec/memberspace.ts
src/engine/fold/vec/vec.ts
src/engine/fold/vec/vecwide.ts

<!-- done: 6 findings, files read: 5 -->
