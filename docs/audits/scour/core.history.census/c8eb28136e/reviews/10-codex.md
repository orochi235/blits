## The census says read-ahead copies discard the owner leap set
- where: src/engine/history/census.ts:262 (mixFields)
- scenario: Seek a group owner forward and project before the next sync consumes the pending leap. The copy gets a new set containing the copied owner, but the census requires a fresh mix's null value. The ahead rule should describe the independently rebuilt set.
- evidence: read
- severity: low
- fix:
- size: line
- cause: direction-independent copy rule for a read-ahead-only transfer
- confidence: sure

## The census expects historical projections to inherit a pending wake
- where: src/engine/history/census.ts:292 (mixFields)
- scenario: Seek into a frame with a waiting change so the live mix schedules a wake, then project a past frame before syncing. The historical copy keeps its constructor's false flag, while the census requires the live true value. Only copyAhead transfers the flag.
- evidence: read
- severity: low
- fix:
- size: line
- cause: shared copy rule for an ahead-only assignment
- confidence: sure

## The census requires a read-ahead projection to inherit the live grid sample cache
- where: src/engine/history/census.ts:387 (mixFields)
- scenario: Sync a mix with a grid, probe it to populate its rounded-time cache, then project at its current time. The projection starts with its own cache, populated only if the copy samples its clock, while the census expects the live values of sampledFor, sampledIs, and sampledRev to be transferred. This makes the census check depend on whether the fixture uses a grid and whether the copy has sampled before inspection.
- evidence: read
- severity: low
- fix:
- size: design
- cause: independently computed cache described as shared
- confidence: sure

## The census promises a historical places view for a mix without history
- where: src/engine/history/census.ts:315 (mixFields)
- scenario: Plot subjects on a mix without history, sync through two frames with no intervening changes, and project back to the first. The projection retains the live places reference from standIn. A cut-specific view is created only for mixes with history, so the read-back rule should say when it shares the reference.
- evidence: read
- severity: low
- fix:
- size: design
- cause: copy rule omits the history condition
- confidence: sure

## The census marks an off-lane decision stale even though movement reads it
- where: src/engine/history/census.ts:71 (voiceFields)
- scenario: Seek back with a fading owned voice kept across the seek and then sync while the child has started again. The seek replaces the lanes without clearing the kept voice's offLane field. The fading-child branch in move.ts reads offLane to decide whether to invalidate lanes. Clearing a leftover wait decision, as the census says is safe, changes that branch when movement runs before the new lanes qualify the voice.
- evidence: read
- severity: low
- fix:
- size: line
- cause: lane invalidation reads a retained decision
- confidence: likely

## Files read

src/engine/history/census.ts

<!-- done: 5 findings, files read: 1 -->
