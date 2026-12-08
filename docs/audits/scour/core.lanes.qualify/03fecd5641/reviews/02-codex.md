## Incremental retirement keeps watching balls belonging to finished voices
- where: src/engine/lanes/qualify.ts:345 (retouch)
- scenario: Keep a scalar lane alive while repeatedly adding and finishing voices on that channel, each weighted by mix.around with a fresh ball. Incremental qualification adds every ball in holdBall, but bury and relane remove no balls. The mix retains all those balls and keeps checking them on subsequent probes, so both memory and probe work can grow with the number of finished voices.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: ball watchers are added on join and only cleared by full qualification
- confidence: sure

## Bounded read records grow when the lane fast path is unavailable
- where: src/engine/lanes/off.ts:63 (markBounds)
- scenario: Keep a long-lived bounded general-path voice and an unbounded general-path voice alongside an unrelated lane. Repeatedly probe fresh subjects inside the bound and drop them. The bounded voice records each nonzero read in its strong Map. With offWide set, markBounds always returns before deleting dropped records, so the Map can retain a record for every dropped subject indefinitely. The same cleanup is skipped for later bounds after an earlier bound falls back to null, and for all bounds when no channels qualify and probes bypass markBounds entirely.
- evidence: read
- severity: medium
- fix: src/engine/voice/drop.ts
- size: function
- cause: full general-path fallback also skips read-record cleanup
- confidence: sure

## A failed finder leaves an incomplete off mask marked current
- where: src/engine/lanes/off.ts:54 (markBounds)
- scenario: An off-lane voice on a disjoint channel uses a finder that throws on its first invocation and succeeds on retry. Catch the first probe's error and probe again at the same time. markBounds already stamped boundsAt and cleared old marks, so the retry can skip the finder and return lane-only values for subjects it should have marked.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: bound mask stamped before finder calls complete
- confidence: sure

## Roles on mixed numeric vectors lerp angle axes in cue order
- where: src/engine/lanes/qualify.ts:208 (requalify)
- scenario: Use vec([mul(), angle()]) and cue three equal-weight keys voices in one role at 0°, 100°, and 240°. The mixed vector's numeric metadata uses its own fold and supplies no turns, so qualification sends the role through sequential channel lerps. Changing cue order changes the angle by more than a whole-turn representation difference, although every angle axis of a role should use the same weighted direction regardless of cue order.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/axes.ts, src/engine/lanes/pull/gather.ts
- size: design
- cause: mixed-vector qualification loses angle axes when selecting role arithmetic
- confidence: sure

## Retiring a lane voice can leave a function patch qualified by a departed peer
- where: src/engine/lanes/qualify.ts:353 (retouch)
- scenario: On a vector channel, cue a keys voice and a live function patch that is eligible only because the keys voice also writes that channel. Probe to qualify them, then retire the keys voice. retouch removes the old lane or crowd row but leaves the function patch laned. Full qualification on the same live voices would report the patch off lanes with reason calls. Retiring the last writer likewise leaves bySlot reporting an open channel, and a later join can take that stale slot as evidence that it qualifies.
- evidence: read
- severity: low
- fix:
- size: function
- cause: incremental retirement assumes removing a laned writer preserves qualification
- confidence: sure

## Files read

src/engine/lanes/off.ts
src/engine/lanes/qualify.ts

<!-- done: 5 findings, files read: 2 -->
