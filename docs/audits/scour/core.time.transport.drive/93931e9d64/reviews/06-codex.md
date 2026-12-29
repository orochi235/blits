## An onSeek listener's seek can be overwritten by a pending start
- where: src/engine/time/transport/drive.ts:52 (driven)
- scenario: Run a taped mix at 0.5 from host time 0, cue a start pinned to host time 1000 at host time 20, and retain the frame at host time 240 (mix time 120). At host time 300 (mix time 150), set rate to -1 and ramp to 0 over 40 ms. In the onSeek listener for sync(1000), unsubscribe and seek to the retained frame at mix time 120. This restores the pending voice and keeps the same drive object. The pin is due, so the outer sync ticks and moves at its original target of 130, overwriting the listener's seek to 120.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/drive.ts
- size: line
- cause: cached seek target used after listener dispatch
- confidence: sure

## A pinned start can miss the sync that hands a forward drive back to the live clock
- where: src/engine/time/transport/drive.ts:69 (driven)
- scenario: With taped history, play at 0.5, cue a voice pinned to host time 1000, and sync to host time 300. Reverse briefly to mix time 110 at host time 340, keeping the cue behind the restored position. Set a steady forward drive rate of 0.1 and sync to 1000. The seek moves the mix to 176 while the underlying pace still maps the pin to 500. The handoff then advances the live host cursor through 1000 and holds the mix clock across the gap, but never visits the pending voice after that change. The voice remains pending until another sync even though the host time it waits for has arrived.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/drive.ts
- size: function
- cause: pending starts are checked before the handoff advances the live host cursor
- confidence: likely

## Seeking to a frame before a join can still report the mix as present
- where: src/engine/time/transport/joined.ts:40 (joinedHere)
- scenario: Sync a shared taped transport at 100 and save its frame number. Sync again at 100 and construct a new mix on the transport, with no intervening taped calls. Seek to the saved frame and ask transport.has(newMix). The frame predates the join, but its host time and tape cursor equal those saved by noteJoin, so has returns true.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/joined.ts
- size: design
- cause: join tracking has no frame identity when host time and tape cursor are shared
- confidence: sure

## Files read

src/engine/time/transport/drive-host.ts
src/engine/time/transport/drive.ts
src/engine/time/transport/joined.ts
src/engine/time/transport/stamps.ts

<!-- done: 3 findings, files read: 4 -->
