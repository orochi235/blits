## The census expects an empty leap set in read-ahead copies that carry pending owner seeks
- where: src/engine/history/census.ts:262 (mixFields)
- scenario: Seek an owning voice forward, then project ahead before syncing. The live mix has the pending leap and copyAhead builds a new set containing the copied owner. The census requires the constructor's null value, so its copy check rejects the intended transfer. The rule should describe an owned read-ahead set and a blank read-back field.
- evidence: read
- severity: low
- size: line
- cause: unconditional blank copy rule for a direction-specific transfer
- confidence: sure

## The census expects projection to reset the caller's retargets option
- where: src/engine/history/census.ts:257 (mixFields)
- scenario: Make a mix with retargets enabled and project it. The projection spreads mix.opts into the new Mixer, which initializes retargets to true, while the census requires the fresh default false. The table should classify this constructor-preserved flag as shared.
- evidence: read
- severity: low
- size: line
- cause: constructor-derived option classified as default state
- confidence: sure

## The census classifies configured role tags as blank in projections
- where: src/engine/history/census.ts:338 (mixFields)
- scenario: Project a mix configured with roles. The projection passes the same roles option to the Mixer constructor, which assigns that reference to roleTags. A default Mixer would have undefined there, so the blank classification rejects the real projection state.
- evidence: read
- severity: low
- size: line
- cause: shared constructor option classified as blank
- confidence: sure

## The census expects read-ahead copies to inherit the live grid sampling cache
- where: src/engine/history/census.ts:387 (mixFields)
- scenario: Probe a gridded live mix to fill sampledFor, sampledIs and sampledRev, then project at its current time with no voices. The projection builds a fresh Mixer, and its direct sampleOf call leaves the fresh cache untouched. The census expects live cache values under share even though the cache starts blank and the copy can populate it independently.
- evidence: read
- severity: low
- size: line
- cause: independent derived cache classified as inherited
- confidence: sure

## Files read

src/engine/history/census.ts

<!-- done: 4 findings, files read: 1 -->
