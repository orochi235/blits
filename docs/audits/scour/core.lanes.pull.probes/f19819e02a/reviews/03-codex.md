## A bounded role member can take the role's fold position before its stagger ends
- where: src/engine/lanes/pull/gather.ts:69 (gatherRole)
- scenario: On a populated lane, cue a bounded keys member in a paint role, then a standalone red layer on color(overlay()), then a blue member of the paint role. Give the first member a stagger that has yet to expire for a subject outside its bound. The intervening red voice prevents inlining. The out-of-bound branch registers the waiting member as the role lead, so the blue layer folds below red. The general path checks whether the member has started before giving it a place at zero weight, so red folds below blue until the stagger expires.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts
- size: function
- cause: the outside-bound shortcut skips the member's visibility check
- confidence: sure

## Lane copy-out calls a replacement channel's copy on an empty array
- where: src/engine/lanes/pull/copyout.ts:38 (filled)
- scenario: Give color(last()) a Channel.copy that returns a frozen snapshot of the winning four-component value. Cue a named keys voice on multiple subjects and probe once the lane is populated. The general path copies the actual contribution and returns the frozen snapshot. The lane calls copy with its empty rest placeholder and then throws writing the first component into the frozen result. A copy that derives metadata from the value also sees the empty placeholder.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: copies a rest placeholder before writing a rest-less result
- confidence: sure

## A heading beside an ordered color makes role color interpolation clip early on lanes
- where: src/engine/lanes/pull/gather.ts:157 (gatherInto)
- scenario: In a kit with vec([angle(), ink(overlay())]), cue three equal-weight keys members of one role over the same subjects. Use heading 0 and the full stored color components for opaque blue, green, and gray. The general path resolves the angle and the ordered color separately. It interpolates the color through the ordered member's role travel and packs it only when folding the result. The lane runs the containing vector's ordinary lerp after each member, which packs and clips the blue-green intermediate into a stack. The third member consequently interpolates from a different color.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/first.ts, src/values/geometry/turns.ts
- size: design
- cause: role gathering substitutes vector keyframe lerp for ordered member travel
- confidence: sure

## Files read

src/engine/lanes/pull/copyout.ts
src/engine/lanes/pull/gather.ts
src/engine/lanes/pull/probes.ts
src/engine/lanes/pull/sample.ts
src/engine/lanes/pull/written.ts

<!-- done: 3 findings, files read: 5 -->
