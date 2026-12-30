## Gone groups retain their subjects indefinitely while the mix is paused
- where: src/engine/voice/gone/gone.ts:183 (expireGone)
- scenario: Under in-memory history, pause a mix at rate zero and retire a voice naming 2,000 objects on a held frame. Keep syncing at rate zero until that frame ages out. The held-frame path expires the voice, but unfiling queues the dead group without freeing its subject list or membership closure. Only a moving mix sweeps the index. Once the gone list empties, even the held expiry path can skip the mix. The group still holds those objects after the host releases them. Held syncs should finish reclaiming the index after the voice expires.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/time/transport/transport.ts, src/engine/voice/gone/filed.ts
- size: design
- cause: deferred index cleanup is driven only by moving frames
- confidence: sure

## A store callback can project a duplicate voice during gone-list compaction
- where: src/engine/voice/gone/gone.ts:173 (expireGone)
- scenario: Use 100 ms of history with a store. Cue pageable A, B, C in that order and have them finish at mix times 10, 80, and 20 respectively. Seek to 85 from 90 so the restored gone list is in voice ID order, then sync forward to 150. Expiry pages A and copies B over A's slot before paging C, leaving B temporarily in two slots. A synchronous `HistoryStore.page` callback for C that reads `mix.project(60).probe(subject)` builds its projection with two copies of B, so a contributing B can be folded twice. The callback should see one B, as the same projection does outside expiry.
- evidence: read
- severity: medium
- size: function
- cause: in-place compaction exposes partially rewritten state to a host callback
- confidence: sure

## Files read

src/engine/voice/gone/filed.ts
src/engine/voice/gone/gone.ts

<!-- done: 2 findings, files read: 2 -->
