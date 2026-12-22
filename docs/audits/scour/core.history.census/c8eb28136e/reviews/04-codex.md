## The census says a projection shares the live pose store even on the masked path
- where: src/engine/history/census.ts:243 (mixFields)
- scenario: Project a played mix at its current time or ahead → copyAhead installs a new Masked around the live lastPoses store, but the census row says the copy stores the same reference. The backward copy shares the store, so the row must distinguish the two paths.
- evidence: read
- severity: low
- fix: test/engine/history/census.test.ts
- size: design
- cause: one copy classification for different projection paths
- confidence: sure

## The places row promises a separate index in projections that share it
- where: src/engine/history/census.ts:311 (mixFields)
- scenario: Place a subject and project the current frame or ahead → standIn assigns the live places object directly to the copy. project replaces it with backTo(cut) only for a historical read under history, yet the row declares own for all copies.
- evidence: read
- severity: low
- fix: test/engine/history/census.test.ts
- size: design
- cause: historical copy classification applied to shared places
- confidence: sure

## The lane decision is marked unread after seek even though describe reports it
- where: src/engine/history/census.ts:72 (voiceFields)
- scenario: Seek back with an active voice that already has a lane decision, then call describe before the lanes decide again → laneOf reads the retained decision. Clearing the field to its fresh value makes describe report why: new instead. The stale flag promises it can be cleared without any read seeing the difference, even though the adjacent comment describes that read.
- evidence: read
- severity: low
- fix: test/engine/history/census.test.ts
- size: line
- cause: diagnostic read omitted from stale classification
- confidence: sure

## The reduced-motion row gives the previous sample for paths that ask the host again
- where: src/engine/history/census.ts:273 (mixFields)
- scenario: Sync while a configured reduce callback returns false, then let it return true before seeking to a recorded frame or projecting backward → seek can assign mix.reduced back to reducedNow, and the backward projection's mirror reads mix.reduced. The host fate promises the previous field value survives a seek, and share promises the projection starts with that same value. Both can be false, as the comment above the row already acknowledges for seek.
- evidence: read
- severity: low
- fix: test/engine/history/census.test.ts
- size: design
- cause: cached host sample conflated with a fresh host answer
- confidence: sure

## Files read

src/engine/history/census.ts
<!-- done: 4 findings, files read: 1 -->
