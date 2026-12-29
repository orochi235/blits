## A past announcement can hide a placement cycle from a next query
- where: src/engine/time/check.ts:161 (anchorWaits)
- scenario: Announce Lead at 50, advance to 100, cue Lead with its start waiting for Reply, then cue Reply with its start waiting for the next Lead start. The checker accepts the past announcement as an independent answer. The resolver excludes it and sees only Lead's unresolved start, so both cues stay pending instead of refusing the cycle.
- evidence: read
- severity: medium
- size: function
- cause: announcement matching ignores the next cutoff
- confidence: sure

## An anchored out can fade a child early while its owner stands still
- where: src/engine/time/place.ts:108 (outTarget)
- scenario: A group is held at rate 0 while a child plays, and the child has an anchored out referring to a future announcement by explicit score. The announcement maps to the group's current reading. The start path preserves the announcement's absolute mix time, but the out path strips it and maps that same local reading back onto the stationary group. The child can fade before the announcement instead of waiting for it.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts, src/engine/marks/timing.ts
- size: design
- cause: end resolution drops the absolute time on stationary owners
- confidence: likely

## A sibling following a delayed start can start early on a stationary owner
- where: src/engine/time/resolve.ts:129 (answer)
- scenario: Stop a group at 100 and cue its child A to start with a scored announcement at 300. A keeps 300 as its absolute start floor. Cue sibling B with `anchor: { start: { with: 'A' } }`. A's start mark is 300, but B inverts it to the group's reading of 100 and skips the floor because A is a sibling. B can start at 100 instead of with A at 300.
- evidence: read
- severity: medium
- size: function
- cause: sibling inversion discards absolute start floors
- confidence: sure

## A next anchor can skip the beat it is delaying a start from
- where: src/engine/time/resolve.ts:305 (nextFrom)
- scenario: Announce beats at 100 and 200 and cue a voice with `start: { with: { name: 'beat', resolver: 'next' }, by: 50 }` at mix time 0. The first beat places it at 150. At frame 110, the next cutoff becomes 110 because the placed start is still ahead. The second beat replaces the first and moves the start to 250. A regular stream of beats can keep postponing the voice that was placed 50 ms after the first beat.
- evidence: read
- severity: medium
- size: design
- cause: next cutoff uses the shifted edge instead of its source mark
- confidence: sure

## A fixed out can be rejected as if it waited on the voice's start
- where: src/engine/time/check.ts:103 (sideWaits)
- scenario: After syncing at 0, cue A with `anchor: { start: { with: 'B' }, out: 200 }` and no fade out. Then cue B with `anchor: { start: { of: 'A', mark: 'out' } }`. A's numeric out already answers 200 while its start is unplaced, and both starts can settle at 200. The checker treats A's out as dependent on A's start and rejects B.
- evidence: read
- severity: medium
- size: function
- cause: unconditional out-to-start dependency
- confidence: sure

## Mutually anchored span floors leave both children pending
- where: src/engine/time/check.ts:99 (sideWaits)
- scenario: In a span with order `together`, cue finite children A and B with `earliest: { with: 'B' }` and `earliest: { with: 'A' }`, respectively. Each fit needs the other's start before it can place either child. Both cues are accepted and the span has no way to advance them. The second cue closes a placement cycle and should be refused.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: design
- cause: cycle checker omits span floor dependencies
- confidence: sure

## A join forgets the absolute floor of a member whose mix drops
- where: src/engine/time/resolve.ts:156 (member)
- scenario: On one mix, hold a group at local 100. A child starts at the later of two scored announcements on another mix, at transport times 250 and 300. The join places it at local 100 with a floor of 300. Drop the announcing mix at 150. Both members fall back to their stored local readings of 100, losing their floor, and the child can start at 150 instead of keeping its last placement at 300.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: design
- cause: join history stores the local reading alone
- confidence: sure

## Giving an owner an out hides a cycle through its coast mark
- where: src/engine/time/check.ts:108 (sideWaits)
- scenario: Cue a plain owner on score s with `anchor: { out: 1000 }`. Cue a finite child whose start is `{ of: { score: 's', name: 'group' }, mark: 'coast' }`, naming that owner. The owner still derives its coast from its children's coasts. The child cannot coast without its start, so the mark never answers while they wait. The checker uses the owner's explicit out to skip the child dependency and accepts the cue.
- evidence: read
- severity: medium
- size: design
- cause: the checker treats owner coast and out as the same dependency
- confidence: sure

## An owner can wait to open until a child that needs it opens
- where: src/engine/time/check.ts:99 (sideWaits)
- scenario: Cue a group to start with a voice named Kid on score s. Then cue Kid on that score under the group, with its start at owner time 0 and a numeric out. Checking the child's out never follows its start through the group's unresolved start. The group sees no finite Kid start, and Kid cannot start until the group opens. The second cue should be refused as a cycle.
- evidence: read
- severity: medium
- size: design
- cause: owned marks omit the owner clock's start dependency
- confidence: sure

## Files read

src/engine/time/anchor.ts
src/engine/time/check.ts
src/engine/time/now.ts
src/engine/time/place.ts
src/engine/time/resolve.ts

<!-- done: 9 findings, files read: 5 -->
