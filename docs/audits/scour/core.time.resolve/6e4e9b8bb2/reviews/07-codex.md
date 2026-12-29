## The cycle check refuses a start that can be placed by an independent out
- where: src/engine/time/check.ts:103 (sideWaits)
- scenario: At time 0 cue A with `anchor: { start: { with: 'B' }, out: 500 }`, then cue B with `anchor: { start: { of: 'A', mark: 'out' } }`. The second cue throws. A's numeric out is resolved while its start is unknown, and the runtime exposes that out through `unplacedMark`, so B can start at 500 and place A there too.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unconditional out-to-start dependency
- confidence: sure

## A past announcement can mask a placement cycle under next
- where: src/engine/time/check.ts:161 (anchorWaits)
- scenario: Announce B at 100, sync past 100, then cue A with its start following `{ with: { name: 'B', resolver: 'next' } }`. Cue B with its start following A. The cycle check treats the old announcement as an independent way to place A and accepts B. A has never had a finite start, so its next query cannot use the past announcement, and both starts remain pending.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cycle check ignores next's time cutoff
- confidence: sure

## A nested all can make any commit while a paused-clock candidate is still unresolved
- where: src/engine/time/resolve.ts:108 (answer)
- scenario: Extend the paused-mix join in test/join.test.ts by wrapping its `{ before: 'beat', by: 100 }` member in `{ all: [...] }`. The ready announcement answers the held mix time and the future beat answers Infinity with a lower bound 100 ms earlier. The inner all returns Infinity without the bound, so the outer any accepts ready even though the equivalent unwrapped anchor waits. The future beat can still beat ready when playback resumes.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: all drops the aggregate lower bound without a start floor
- confidence: sure

## Next skips the mark that placed a pending voice when a positive offset delays its start
- where: src/engine/time/resolve.ts:306 (nextFrom)
- scenario: At mix time 0 announce beats at 100 and 400. Cue a voice with `anchor: { start: { with: { name: 'beat', resolver: 'next' }, by: 100 } }`. Its start is placed at 200. Sync at 150 and the query now looks from 150, discards the beat at 100, and moves the start to 500. The original beat's offset start at 200 is still ahead and should remain the next placement.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: next compares unshifted marks with the placed start and current time
- confidence: sure

## An anchored out or end fires early on a stationary owner
- where: src/engine/time/place.ts:202 (outNext)
- scenario: Use the stopped owner in test/engine/time/origin-floor.test.ts, held at local 100 from mix time 100. Cue a looping child under it with an out following the external bell at 300. Resolution converts 300 to local 100 and computes a mix floor of 300, but outTarget returns only the local time. outNext maps 100 back to the beginning of the hold and makes the child fade before 300.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts
- size: function
- cause: out resolution discards the absolute mark on a stationary clock
- confidence: sure

## A sibling following a start on a held clock loses the start's mix floor
- where: src/engine/time/resolve.ts:130 (answer)
- scenario: In the stopped-owner scene from test/engine/time/origin-floor.test.ts, kid follows the external bell at 300 and is correctly held by its start floor. Cue another child of that owner with `anchor: { start: { with: 'kid' } }`. Kid's mark is 300, but the sibling resolves it to local 100 without the floor and can start before kid while the clock still reads 100.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: sibling marks are excluded from stationary-clock floor preservation
- confidence: sure

## A joined start loses a known mark's mix floor when the announcing mix drops
- where: src/engine/time/resolve.ts:155 (member)
- scenario: Hold an owner at local 100, as in test/engine/time/origin-floor.test.ts. A child uses an all join of two scored announcements. The first is scheduled for mix time 300 and the second is still unresolved. Drop the other mix that announced the first mark, then announce the second for mix time 150 on the surviving mix. Both times map to the same local 100. The join remembers the first member's local 100 but loses its floor of 300, so it places the child at 150 instead of honoring the later remembered mark.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: design
- cause: join history records local time alone
- confidence: sure

## A score-qualified query cannot follow a sibling's pre-opening start
- where: src/engine/time/resolve.ts:124 (answer)
- scenario: Cue an owner to start at 500 and give its child `lead` score `s` and local start -50. Another child can follow `{ with: 'lead' }` on the same score and read that start on the extended owner clock. Using `{ with: { name: 'lead', score: 's' } }` with the same uniquely matching sibling instead leaves the follower pending. The selected sibling and its mark are the same in both cases.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: clock extension depends on query scope instead of the picked voice's owner
- confidence: sure

## Cueing a child can close an undetected cycle through its owner's start
- where: src/engine/time/check.ts:100 (sideWaits)
- scenario: Cue an owner whose start follows `{ with: { name: 'child', score: 's' } }`, then cue that named child on score `s` under the owner with local start 50. The owner waits for the child's mix-time start, which cannot be known until the owner is placed. The child cue is accepted and both wait indefinitely. The placement check needs to account for the implicit owner-clock dependency even when the new child has only a numeric local start.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: design
- cause: the dependency graph omits the clock a mark is projected through
- confidence: sure

## Files read
src/engine/time/anchor.ts
src/engine/time/check.ts
src/engine/time/now.ts
src/engine/time/place.ts
src/engine/time/resolve.ts

<!-- done: 9 findings, files read: 5 -->
