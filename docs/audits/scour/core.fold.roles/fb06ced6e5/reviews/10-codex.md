## Antipodal angle layers average differently depending on the layer beneath them
- where: src/engine/fold/roles/layerfold.ts:126 (layered)
- scenario: Replace an angle with 90° at weight 1, then mix 0° and 180° at weight 0.5 each. The run returns 90° because it averages offsets of −90° and 90° after their directions cancel. The same alternatives in a role average to −90°, because cancellation falls back to distances from 0°. At full coverage the run should reach that same heading.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: circular cancellation uses the underlying layer as its reference
- confidence: sure

## Flat roles miss circular means inside nested vectors
- where: src/engine/fold/roles/rolefold.ts:218 (byMember)
- scenario: Fold three equal-weight alternatives on `vec([vec([angle(), sum()]), sum()])` with headings 120°, 240°, and 0° and all sums zero. The nested member is interpolated pairwise, leaving 120° in that order. A mix resolves the nested heading by its circular mean and gives 0°.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: nested angles fall through to ordinary vector interpolation
- confidence: sure

## Flat roles on mixed vectors overwrite input when the output overlaps
- where: src/engine/fold/roles/rolefold.ts:229 (byMember)
- scenario: Run `role(vec([sum(), mul()]))` on `Float64Array.of(2, 4, 10, 20)` with two members and all weights 0.5, reusing the values buffer for output at offset 2. Writing the sum result 3 overwrites the first multiplier 10 before it is read, so the result is [3, 11.5] instead of [3, 15]. The homogeneous vector path supports this same overlapping layout.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: writes are interleaved with member reads
- confidence: sure

## Ordered-color roles call a neighboring vector member's lerp without its receiver
- where: src/engine/fold/roles/first.ts:49 (roleTravelOf)
- scenario: With lanes disabled, use a vector combining `color(overlay())` and a custom two-number channel whose `lerp` method reads `this.rest`. Fold two positive-weight role members writing full-width vectors. The ordered color selects the vector's special role travel, which calls the neighboring member's extracted method with undefined as `this` and throws. The vector's ordinary interpolation calls the same method on its channel.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: extracted channel method loses its receiver
- confidence: sure

## A nested probe can make an unread sharing voice disappear from the outer role fold
- where: src/engine/fold/roles/roles.ts:92 (foldRoles)
- scenario: With lanes enabled, use an unregistered sum such as `{ ...sum() }` to keep sampling on the general path. Cue a role member that returns 2 and probes B when called for A. Cue an ordinary sharing patch afterward that returns 4 and calls `setting.keep` only for B, using the dynamic state pattern that turns a sharer into a per-subject voice. On the first probe of A, the inner read of B unshares the later voice. The outer fold refreshes the sharer cursor but keeps its pre-read chain for A, which lacks the newly unshared voice. It returns 2 instead of 6. The non-role fold relinks and resumes at the next voice when the chain version changes.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: sharer changes refresh only one of the two fold cursors
- confidence: likely

## Files read

src/engine/fold/roles/first.ts
src/engine/fold/roles/layerfold.ts
src/engine/fold/roles/role.ts
src/engine/fold/roles/rolefold.ts
src/engine/fold/roles/roles.ts
src/engine/fold/roles/roster.ts

<!-- done: 5 findings, files read: 6 -->
