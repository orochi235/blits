## A named show cue keeps a stale in mark when one of its layers changes
- where: src/engine/marks/marked.ts:52 (MarkIndex.touch)
- scenario: Play a named show kind with two layers whose fade-ins last 20 ms and 100 ms. At 50 ms, read marks through 100 ms, then use the longer layer's returned handle to start a 20 ms fade-out. Read the same window before the next sync. The named boundary still lists its in mark at 100 ms. A fresh walk omits it because one layer can no longer reach in.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: invalidation follows owner links and misses the cue-layer dependency
- confidence: sure

## Arc part marks can stay indexed at the old blend boundary after reduced motion takes effect
- where: src/engine/marks/marked.ts:140 (MarkIndex.flush)
- scenario: Keep a completed arc in history with no enter, a 100 ms hold, a 100 ms exit, a 40 ms blend and a 200 ms active patch with a custom mark at 110 ms. With reduced motion off, that mark fits inside the active part's blend tail. Toggle the reduce callback between frames and read marks, then sync once while the arc remains in history and read again. The first read rebuilds against the old sampled flag. The finished part receives no due visit, so the second read still lists the custom mark even though a fresh walk now ends the part at 100 ms and omits it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the cache tracks the current reduce callback answer but misses changes to the sampled reduced flag
- confidence: sure

## A throwing reduce callback leaves the mark index incomplete on retry
- where: src/engine/marks/marked.ts:179 (MarkIndex.rebuild)
- scenario: On the first marks read of a mix with a fade-in, the reduce callback returns normally for the initial flag check and throws once when the fade-in mark calls it. Repeat the same read after the callback resumes returning its original value. The index returns no voice marks because the failed rebuild cleared the rebuild flag before publishing any entries. A throw during incremental flush can likewise invalidate old entries before their replacements are published.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cache validity changes before mark evaluation completes
- confidence: sure

## A score anchor can start at the pre-wake end of a sleeping voice's fade
- where: src/engine/marks/scored.ts:118 (scoreVersion)
- scenario: Let a named, scored voice freeze and put its mix to sleep by reading inert at 1000 ms. Start a 100 ms fade on that handle, then cue a voice anchored after the scored voice, so placement caches its provisional end at 1100 ms. Wake with a sync at 60000 ms. wakeVoice moves the fade end to 60100 ms but only calls schedule, which dirties the marks index without changing the score version. Placement can reuse 1100 ms and start the follower on the waking sync instead of waiting for the fade to finish.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/doze.ts
- size: line
- cause: wake-time retiming skips score version invalidation
- confidence: sure

## Files read

src/engine/marks/marked.ts
src/engine/marks/scored.ts

<!-- done: 4 findings, files read: 2 -->
