## A child's published start moves when its owner changes rate after the child starts
- where: src/engine/time/map.ts:27 (mixTime)
- scenario: Start a child at owner time 50 on a rate-1 owner, then set the owner's rate to 2 at mix time 200. The child's public start mark becomes 125 by extrapolating the new rate backward. It started at mix time 50. The existing expected-failure case in test/time-map.test.ts exercises this sequence.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: function
- cause: Historical placement uses the current clock's inverse
- confidence: sure

## Historical owner reads expose descendants before an anchored owner can start
- where: src/engine/time/origin.ts:37 (ownerReadingAt)
- scenario: Pause a top-level owner at local time 100. Anchor a nested owner to a nonsibling's future mark at mix time 300, so resolve.ts gives it local start 100 and startFloor 300. At mix time 200, starts() keeps the nested owner pending, but ownerReadingAt returns its remapped clock because its parent already reads 100. Historical anchor resolution and descendant elapsed queries can consume that reading before the owner opens. The current ownerReading path has the same missing floor check.
- evidence: read
- severity: medium
- fix: src/engine/time/map.ts
- size: function
- cause: Owner visibility checks local start alone
- confidence: sure

## A nested owner's fade can finish before it was cued
- where: src/engine/time/started.ts:37 (startedAt)
- scenario: Run an owner at rate 1 until mix time 200, seek it to local 0, then cue a nested owner at local 100 with a 100 ms fade in. The nested owner begins at mix time 300. firstUnder finds the parent's earlier crossing at mix time 100. The cue-time clamp only applies when the parent's cue-time reading equals the nested owner's start, so ownWeight counts the fade from 100 and applies full weight at 300. The fade should begin at the first eligible crossing after the cue.
- evidence: read
- severity: medium
- fix: src/engine/time/map.ts
- size: function
- cause: First crossing search includes playback before a waiting child's cue
- confidence: sure

## Next-reach timing uses the wrong plateau edge below a reversed ancestor
- where: src/engine/time/map.ts:44 (through)
- scenario: Run an outer owner and a rate-1 inner owner from 0 to 400, with the inner owner's remap holding child time 100 across inner elapsed 100 to 300. Reverse the outer owner at mix time 400. nextReach for a child starting at local 0 and reading elapsed 100 uses the inner owner's local forward direction and inverts 100 to 100, reporting mix time 700. The effective direction is backward and the first arrival is at the other edge, mix time 500. The marked conversion already uses the ancestor direction for this setup.
- evidence: read
- severity: medium
- fix: src/engine/time/map.ts
- size: line
- cause: Next-reach remap inversion uses local direction
- confidence: sure

## Clock change enumeration includes canceled turns of top-level owners
- where: src/engine/time/map.ts:781 (turnsOf)
- scenario: At mix time 100 ramp a top-level owner from rate 1 to -1 over 200 ms, then set its rate back to 1 at mix time 150. The old stint retains its planned turn at 200. turnsOf returns 200 because the root branch skips the stint validity check, and changesOf passes the fictitious boundary to trim.ts as an owner clock change. The owner has no turn at 200.
- evidence: read
- severity: low
- fix: src/engine/time/map.ts
- size: function
- cause: Root turn enumeration skips replacement stints
- confidence: sure

## Files read

src/engine/time/map.ts
src/engine/time/origin.ts
src/engine/time/started.ts

<!-- done: 5 findings, files read: 3 -->
