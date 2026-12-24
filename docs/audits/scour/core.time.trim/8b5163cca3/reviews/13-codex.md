## Trimming forgets the played portions of clocks restored from older owned-voice stores
- where: src/engine/time/trim.ts:103 (legsOf)
- scenario: Restore an owned voice from a 2.0.0 store that contains several earlier owner-local clocks. In src/engine/time/old-clocks.ts, stintsGiven restores those clocks with valid local boundaries and since = -Infinity because the store kept their order but no write times. Keep playing forward and change the child's rate each frame until the first trim. For each legacy clock followed by another legacy clock, legsOf sees to = -Infinity and skips it before considering any owner-local boundaries. An intermediate legacy clock that dated a previously met stagger delay or mark is therefore treated as never played, and thinned drops it with an empty mine list. Reads after the trim can date that delay or mark differently from reads immediately after restoration, even below the limit for clocks in use.
- evidence: read
- severity: medium
- fix: src/engine/time/old-clocks.ts
- size: design
- cause: legacy write-time sentinel treated as an actual end of play
- confidence: likely

## A sleeping rate write can move the rebuild date of a seek made before sleep
- where: src/engine/time/stints.ts:332 (wokeStints)
- scenario: On a running mix, seek a stateful voice at mix time 100 with the default rebuild behavior. Put the mix to sleep before another sync, change only that voice's rate, then wake at mix time 200. The awake seek stint stays at 100 because its n precedes dozedStints. wokeStints nevertheless returns 100 from the sleeping rate stint, and wakeVoice uses that return for redated, moving rebuiltAt from 100 to 200 for the voice and any descendants rebuilt at 100. Later origin and step searches use 200 as the rebuild boundary, while the seek and its rebuild took effect at 100.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/doze.ts
- size: design
- cause: rebuild provenance inferred from a shared mix timestamp
- confidence: sure

## Files read

src/engine/time/limits.ts
src/engine/time/stints.ts
src/engine/time/trim.ts

<!-- done: 2 findings, files read: 3 -->
