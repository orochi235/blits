## A role probe can return an out-of-bounds rest
- where: src/engine/mix/probe.ts:81 (roleOf)
- scenario: Use sum({ bounds: [10, 100] }) as in test/rest.test.ts and probe an uncued subject with { role: 'body' }. The role probe returns 0, while the normal probe delivers a rest of 10. Adding an unrelated active role can switch the same missing-role probe to the clamped path.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: rest-only return bypasses bounds
- confidence: sure

## Holding a custom class-valued channel aliases the pose returned to the host
- where: src/engine/mix/held-poses.ts:65 (HeldPoses.hold)
- scenario: Add grid: 100 and lanes: false to the copied Point channel pattern in test/rest.test.ts, with a mutable coordinate and a linked subject. Edit the coordinate on the first probe's returned Point, then probe again within the same grid frame. The cache stored that same Point through the generic copy, so the second probe's channel copy reproduces the host's edit instead of the folded coordinate.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: cache capture bypasses Channel.copy
- confidence: sure

## A role probe publishes weights and advances live voice records
- where: src/engine/mix/probe.ts:83 (roleOf)
- scenario: With lanes disabled, cue the 'hand' role from test/engine/fold/roles/probe-role.test.ts and sync. Probe the subject only with { role: 'hand' }, then call the role member's handle.weightOf(subject). The side read publishes the member's weight on its live record even though the subject has had no normal probe. A first side read at a new frame also steps stateful patches and can take a live from: 'current' base, including for voices outside the requested role.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/roles.ts, src/engine/fold/contribution.ts
- size: design
- cause: side probe uses the live fold and live contribution records
- confidence: sure

## Seeking within a grid cell can replay a hit before the seek destination
- where: src/engine/mix/hosts.ts:68 (book)
- scenario: On a taped mix with grid: 100, book a voice's hit at 50 ms with a 40 ms late window. After playing past 100 ms, seek back to 75 ms and sync 5 ms later. Book.sought initializes the hit cursor at the sampled time of 0 ms. The next scan can take the 50 ms hit 30 ms late, even though playback resumed at 75 ms and did not cross it.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: booker uses quantized pose time for the seek cursor
- confidence: sure

## Files read
src/engine/mix/gain.ts
src/engine/mix/held-poses.ts
src/engine/mix/hosts.ts
src/engine/mix/probe.ts
src/engine/mix/refuse.ts

<!-- done: 4 findings, files read: 5 -->
