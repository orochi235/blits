## A frame seek leaves undrained events from later paused frames in the queue
- where: src/engine/history/seek/seek.ts:558 (back)
- scenario: Pause a mix with history, save its frame number, then sync again at rate zero. In the later frame, cue and probe a voice whose patch calls setting.send in its sample callback, as the pinger patch in the debug tap test does. Leave the event undrained, seek to the saved frame, and call drain. The later voice is parked, but its event survives because its timestamp still equals the sought mix time. The drain should exclude events from the discarded frame.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: design
- cause: queued events have a time cutoff but no frame cutoff
- confidence: sure

## A forward seek can lose a waiting span child's leap on its destination frame
- where: src/engine/history/seek/seek.ts:369 (seekTo)
- scenario: At mix time 20, pause a span and seek its handle across a pending child's start, as in the owner-leap regression. Advance the mix and rewind to a frame before the handle seek. Seek forward to exactly 20 so replay makes the handle seek at the destination. Save the resulting frame number, sync so the child starts, and seek back to the saved frame. The child is restored as live because the pending-child list was recorded in the replay frame immediately before the saved frame. The saved frame should still show the child pending.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/leaps.ts
- size: function
- cause: the extra frame after replay skips the move without carrying the pending leap
- confidence: sure

## A failed forward seek can permanently forget a voice still within the original history window
- where: src/engine/history/seek/seek.ts:370 (seekTo)
- scenario: On a shared transport with 100 ms of history and no store, let a short voice in the first mix finish at 30 ms. At 50 ms, seek forward to 200 ms with a span fit in the second mix that throws once, as in the forward-seek fault regression. The first mix completes its move and forgets the finished voice because 30 is below the provisional history cutoff of 100. The catch restores the transport to 50 ms, but rebuilding from cued and gone voices cannot recover the forgotten one. A seek to a retained frame where the short voice was live now omits it.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/mix/each.ts
- size: design
- cause: irreversible history expiration during a provisional move
- confidence: sure

## Paged history keeps all of a long-lived owner's leap records in RAM
- where: src/engine/history/seek/leaps.ts:18 (leap)
- scenario: Run a long-lived owner on a mix with a history store and a host-bounded tape, syncing and seeking the owner forward on successive frames. Finite history.ms pages out older frames, but every new leap copies all previous leaps into a new array and retains their pending Voice references. The live memory and the work per new leap grow with the whole session even after the frames leave memory.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts, src/engine/history/paging.ts
- size: design
- cause: paging disables both leap retention cutoffs without paging leaps
- confidence: sure

## A failed backward seek between frames can leave the current frame number invalid
- where: src/engine/history/seek/seek.ts:393 (seekTo)
- scenario: Sync a historical mix with a custom span fit at 50 and 200 ms. Then make the fit throw once during a seek back to 150 ms, between those frames. The seek has already removed the 200 ms frame and changed the clock when the move to 150 throws. It never ticks the replacement frame, so mix.seq still names the removed frame and seek({ frame: mix.seq }) rejects it. A failed seek should leave a coherent current frame and clock.
- evidence: read
- severity: medium
- size: design
- cause: destructive rewind precedes a fallible move with no rollback
- confidence: likely

## Files read
src/engine/history/seek/leaps.ts
src/engine/history/seek/seek.ts
<!-- done: 5 findings, files read: 2 -->
