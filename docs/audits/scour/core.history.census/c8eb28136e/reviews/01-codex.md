## The census treats discovery of kept state as independent of history
- where: src/engine/history/census.ts:91 (voiceFields)
- scenario: Run the state-keeping fade in the expected-failure test at test/engine/history/seek/seek.test.ts:1465, then seek back before its first keep. The later keeping flag survives and the fade counts from a rebuilding seek instead of the voice's start. Straight play at the earlier time uses the voice's start.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/history/tape/project.ts, src/engine/voice/voice.ts
- size: design
- cause: time-dependent discovery recorded as host state
- confidence: sure

## The census marks the last lane decision safe to clear after rewind even though describe reads it
- where: src/engine/history/census.ts:72 (voiceFields)
- scenario: Probe a running laned voice, seek back to a frame where it is still cued, then call describe before probing again. describe reads laneDecision and reports the last qualification. Clearing the field as allowed by stale makes the same call return why: 'new', against the last-probe contract in src/types/outline.ts:75.
- evidence: read
- severity: low
- fix: test/engine/history/census.test.ts
- size: function
- cause: observable diagnostic grouped with discarded lane bookkeeping
- confidence: sure

## The census gives lastPoses one copy rule for two different projection paths
- where: src/engine/history/census.ts:243 (mixFields)
- scenario: Project a live mix into the future, then compare the copy's lastPoses with the live store. copyAhead replaces the shared store assigned by mirror with a distinct Masked store. A checker applying the declared share rule rejects that ordinary read-ahead path, although the comment correctly describes the mask.
- evidence: read
- severity: low
- fix: test/engine/history/census.test.ts
- size: design
- cause: one copy category for direction-dependent behavior
- confidence: sure

## The census says projections own the placement index they actually share
- where: src/engine/history/census.ts:311 (mixFields)
- scenario: Place a subject, then project the mix ahead. standIn assigns copy.places = mix.places, leaving the non-null placement index identical by reference. The own rule requires distinct objects and would reject this ordinary projection, while the census comment describes sharing.
- evidence: read
- severity: low
- fix: test/engine/history/census.test.ts
- size: design
- cause: placement ownership rule omits shared read-ahead path
- confidence: sure

## The census requires reducedNow to survive a seek that resamples it
- where: src/engine/history/census.ts:273 (mixFields)
- scenario: Run a history-enabled mix with reduce reading a mutable accessibility preference. Sync while the preference is off, turn it on without another sync, and seek to an exact retained frame. The seek refreshes reducedNow from the current host answer at src/engine/history/seek/seek.ts:641, changing it from false to true. The census test's host rule requires the pre-seek value, contradicting both the engine and the comment just above the entry.
- evidence: read
- severity: low
- fix: test/engine/history/census.test.ts
- size: function
- cause: cached host answer classified as preserved host state
- confidence: sure

## Files read

src/engine/history/census.ts

<!-- done: 5 findings, files read: 1 -->
