## A single role member bypasses replacement color width validation
- where: src/engine/fold/roles/role.ts:144 (foldRole)
- scenario: In a lanes-disabled mix with a color(last()) field, cue a patch in a role that feeds back a five-number ink() pose into that field. Both channels expose number[] values. With one positive-weight member, foldRole accepts the five numbers and publishes them as the replacement. An unroled cue refuses the same value through checkReplacement, and a second writing member makes the role's own replacement lerp refuse it too. The width check should also apply to the first member.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/role.ts
- size: line
- cause: first-member path skips replacement width check
- confidence: sure

## An ordered color member bypasses the enclosing vector's custom lerp
- where: src/engine/fold/roles/first.ts:37 (roleTravelOf)
- scenario: Before building a lanes-disabled mix, set the lerp of a vec packing sum() and color(overlay()) to (a, b, u) => u < 0.75 ? a : b. Cue two equal-weight alternatives in one role whose position components are 10 and 30. The role uses the synthesized member lerps and position becomes 20 although the supplied vector lerp holds it at 10. The stock ordered-member travel should not override a host's replacement for the whole vector's lerp.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/first.ts, src/engine/fold/vec/vecwide.ts
- size: function
- cause: synthesized travel is selected without checking the enclosing lerp
- confidence: sure

## Reentering a flat packed role overwrites axes already computed by the outer fold
- where: src/engine/fold/roles/rolefold.ts:189 (byMember)
- scenario: Build a flat role for vec([sum(), customTwoAxisChannel]) with a custom member fold that reads a second subject by calling the same flat fold once, guarded against recursion. Give the first subject a position of 10 and the second a position of 30, each at full weight. The outer call has already staged 10 when the member callback runs. The inner call replaces it with 30 and the outer call publishes 30 alongside the first subject's custom member. The in-progress result and taken weights should survive the nested read.
- evidence: read
- severity: low
- fix: src/engine/fold/roles/rolefold.ts
- size: function
- cause: staged results shared across nested calls
- confidence: sure

## A retained projection can inherit a role band from a later live frame
- where: src/engine/fold/roles/roles.ts:128 (foldRoles)
- scenario: On a lanes-disabled mix, cue a role writing an optional last() field with a clock-driven weight. Use an on threshold of 0.6 and an off threshold of 0.4. Probe at weight 0.8, advance to weight 0.5, probe again, and keep a projection at that frame without probing it. Advance the live mix to weight 0.2 and probe to turn the band off. The first probe of the retained projection takes the now-off band through rolesAhead, so its weight of 0.5 omits the field even though the field was on at the projected frame.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/roles.ts, src/engine/history/tape/copy.ts
- size: design
- cause: lazy band seeding reads the mutable live chain
- confidence: sure

## Files read

src/engine/fold/roles/first.ts
src/engine/fold/roles/layerfold.ts
src/engine/fold/roles/role.ts
src/engine/fold/roles/rolefold.ts
src/engine/fold/roles/roles.ts
src/engine/fold/roles/roster.ts

<!-- done: 4 findings, files read: 6 -->
