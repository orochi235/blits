## Restoring every archived announcement can leave mark queries reporting a history miss
- where: src/engine/history/unpage.ts:25 (restore)
- scenario: Use the supported store that returns everything, as test/store.ts does, and let announcements at 10, 20, and 30 ms compact while advancing to 200 ms with a 30 ms memory window. Prepare and project at 25 ms. The restore installs all archived marks and consumes the preparation, but retains the gap because 25 is later than its recorded earliest time. A subsequent marks(0, 40) throws HistoryMiss even though all three marks are already in memory.
- evidence: read
- severity: medium
- size: function
- cause: gap clearing uses the requested load time instead of restored mark coverage
- confidence: sure

## A live subject's send page can overwrite a previous life in the same frame
- where: src/engine/history/leave-expiry.ts:29 (watchLeavings)
- scenario: With a fixed-step sending patch, sync to a time past the voice's start, probe a subject, drop it, and probe it again before syncing. Both records can send in that frame because a fresh record catches up from the voice's start by default. Keep probing the second life. When the first leaving expires its send count is paged, but when the second life's send log ages out that frame, logSend writes the same store key and overwrites it. That second page also omits the life order, so lives assigns it to the already-ended first life. A prepared seek to the end of the shared frame then restores a sent count of zero for the second life even though its steps already sent events.
- evidence: read
- severity: medium
- fix: src/engine/history/leave-expiry.ts, src/engine/fold/step-sends.ts, src/engine/history/unpage-voice.ts, src/engine/history/paging.ts
- size: design
- cause: send pages combine lives only within a single expiry write
- confidence: sure

## Archived motion sightings can restore a collected object as a string subject
- where: src/engine/history/unpage-voice.ts:163 (unpageVoice)
- scenario: Probe object subjects inside a motion stagger, let their pending sightings clear, and keep using the voice until metLeft pages its old entries. Drop an object and let it be collected after its leaving expires. The met writer omitted the object-subject marker, so after key finalization the loader resolves the object's string key as a primitive subject. Seeking before the archived sighting cleared installs that string in voice.met, where landed skips it without removing it because no record reaches it. The phantom entry can keep landsIn returning zero while real motion is still moving.
- evidence: read
- severity: low
- fix: src/engine/voice/records/held.ts
- size: function
- cause: missing object identity marker on met pages
- confidence: sure

## A compact history load can lose the rebuild marker that suppresses duplicate sends
- where: src/engine/history/unpage-voice.ts:192 (unlog)
- scenario: Use a fixed-step sending patch with snapshots spaced far enough apart that a voice handle seek rebuilds after the last snapshot. Let the patch send again in a subsequent frame before the next snapshot. After both send frames have paged out, prepare and seek to that later send frame with a store that returns the documented latest row at or before the target for each key. The returned count has no record of the earlier reset. putBack sees the count but no zero after the snapshot, and the next rebuild clears the count, so stepping can deliver those events again.
- evidence: read
- severity: medium
- fix: src/engine/fold/step-sends.ts, src/engine/history/leave-expiry.ts, src/engine/history/unpage-voice.ts, src/engine/history/seek/seek.ts
- size: design
- cause: rebuild boundaries are encoded only in earlier send rows
- confidence: likely

## Files read

src/engine/history/leave-expiry.ts
src/engine/history/pack.ts
src/engine/history/unpage-voice.ts
src/engine/history/unpage.ts

<!-- done: 4 findings, files read: 4 -->
