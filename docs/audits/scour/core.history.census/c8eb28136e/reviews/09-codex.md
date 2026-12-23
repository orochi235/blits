## The census says an ahead projection inherits the live grid sample cache
- where: src/engine/history/census.ts:387 (mixFields)
- scenario: Sync and probe a mix configured with a 20 ms grid at 45 ms, then project its current time. The live cache contains the clock time, rounded sample and grid revision. The projection starts with constructor defaults and fills its cache on its own first rounded read. The census requires all three initial values to match the live cache, so its copy assertion would reject this valid projection if the scene exercised a populated grid cache.
- evidence: read
- severity: low
- fix: test/engine/history/census.test.ts
- size: line
- cause: independently computed cache classified as copied
- confidence: sure

## The census requires ahead projections to discard pending owner jumps
- where: src/engine/history/census.ts:262 (mixFields)
- scenario: Seek a running owner forward and project the current mix time before the next sync. The pending jump set is populated by the owner's seek and copyAhead builds a new set containing the copied owner. The census expects the constructor default null, so its copy assertion would reject the valid populated set. A read back takes the blank value.
- evidence: read
- severity: low
- fix: test/engine/history/census.test.ts
- size: line
- cause: one copy rule for distinct projection directions
- confidence: sure

## The census says historical readbacks inherit a wake pending on the live mix
- where: src/engine/history/census.ts:292 (mixFields)
- scenario: With history enabled, cue a voice during sleep so the live mix has waking set, then project an earlier retained frame before the next sync. The historical copy starts with waking false. Only copyAhead transfers the live flag. The census expects equality in both directions, so its assertion would reject the historical copy when the live wake is pending.
- evidence: read
- severity: low
- fix: test/engine/history/census.test.ts
- size: line
- cause: ahead-only wake transfer classified as unconditional
- confidence: sure

## Files read

src/engine/history/census.ts

<!-- done: 3 findings, files read: 1 -->
