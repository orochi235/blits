## A paged send from a re-added subject can be restored to its previous life
- where: src/engine/history/unpage-voice.ts:234 (lives)
- scenario: On a mix with a store and a fixed-step patch that sends, drop a probed subject and probe it again in the same frame after the voice has run for several steps. The new record can catch up and send in that frame. Keep probing until logSend pages that frame. Its sent row has no life order, so on restore lives assigns it to the record that left earlier in the frame. A seek to the end of that frame can lose the new record's suppression count and emit steps that already sent.
- evidence: read
- severity: medium
- fix: src/engine/fold/step-sends.ts, src/engine/history/paging.ts, src/engine/history/leave-expiry.ts
- size: design
- cause: live send paging omits life order and the store key does not distinguish lives
- confidence: likely

## Restoring all archived announcements can leave mark queries throwing HistoryMiss
- where: src/engine/history/unpage.ts:25 (restore)
- scenario: Announce several marks of the same name and let the middle marks page out. Use an all-records store like test/store.ts, then prepare and project to a time later than the oldest compacted mark but still past the memory horizon. unpageTransport installs all the announcements, but restore clears the prepared load and leaves markGap set because the requested time was later than markGap.time. A marks() query across the compacted range then throws HistoryMiss even though all its marks are already in memory.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts
- size: function
- cause: gap clearance depends on preparation time rather than which marks were restored
- confidence: sure

## Files read

src/engine/history/leave-expiry.ts
src/engine/history/pack.ts
src/engine/history/unpage-voice.ts
src/engine/history/unpage.ts

<!-- done: 2 findings, files read: 4 -->
