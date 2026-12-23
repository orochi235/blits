## The census expects a blank leap set even when a projection copies pending leaps
- where: src/engine/history/census.ts:262 (mixFields)
- scenario: Seek a playing owner forward on its handle, then project at the mix's current time before the next sync consumes the leap. copyAhead in src/engine/history/tape/copy.ts builds a new leapt set containing the copied owner. The census expects the constructor's null, so exercising this state in the copy test would reject the intended carryover. The ahead rule should describe the owned set.
- evidence: read
- severity: low
- fix: test/engine/history/census.test.ts
- size: line
- cause: one copy rule for both projection directions
- confidence: sure

## The places census calls a history-free read back a historical view
- where: src/engine/history/census.ts:315 (mixFields)
- scenario: Plot subjects on a mix without history, sync twice with no intervening changes, and project between those syncs. standIn shares the live Places object and projectAll only calls backTo when history is enabled. The census says a read back takes a view even on this path. The copy test's view fallback accepts the live reference when backTo was never called, so it cannot enforce the distinction.
- evidence: read
- severity: low
- fix: test/engine/history/census.test.ts
- size: design
- cause: copy rules branch on time direction alone
- confidence: sure

## Files read

src/engine/history/census.ts

<!-- done: 2 findings, files read: 1 -->
