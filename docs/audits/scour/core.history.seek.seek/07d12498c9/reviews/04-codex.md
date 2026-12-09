## Repeated rewinds accumulate leap entries for discarded frames
- where: src/engine/history/seek/leaps.ts:52 (carryLeaps)
- scenario: Use the paused span and waiting child from the owner-leap regression test. Save the rewind frame, sync once to start the child, seek to the saved frame, and use the new rewind frame as the next saved frame. Each iteration appends another leap at the same mix and host time. Frames eventually removes older same-time frames, but leapBack keeps their entries and carryLeaps never prunes them. A long scrub retains an ever-growing list on the span with history bounded in memory.
- evidence: read
- severity: medium
- size: function
- cause: rewind copies bypass leap retention
- confidence: sure

## A forward seek onto an owner seek loses the pending leap from its landing frame
- where: src/engine/history/seek/seek.ts:369 (seekTo)
- scenario: Record a paused span seeking across a child's start, like the owner-leap case in test/seek-regressions.test.ts. Seek back before that call and then forward to its exact mix time. Replay records the leap in the replay frame and leaves the child pending. seekTo opens another numbered frame at that time without moving or carrying the leap. Save that frame, sync to start the child, then seek to the saved frame. leapBack finds no leap for that frame and the restored owner clock makes the child live, although it was pending when the saved frame was shown.
- evidence: read
- severity: medium
- size: function
- cause: redundant frame tick after replay
- confidence: sure

## A failed forward seek can permanently settle a handle promise
- where: src/engine/history/seek/seek.ts:370 (seekTo)
- scenario: Use the two-mix throwing fit setup in test/seek-regressions.test.ts, with a finite non-freezing voice in the first mix whose done promise was obtained before the seek. Seek past its end so moving the first mix retires it, then let the second mix's fit throw. The rollback reopens the voice and a later read of handle.done gets a fresh promise, but the promise already returned to the host stays settled even though the seek failed and the voice is live.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/voice/voice.ts
- size: design
- cause: promise settlement occurs before seek commits
- confidence: sure

## A rewind can skip recorded calls when paused frames have expired
- where: src/engine/history/seek/seek.ts:435 (endOf)
- scenario: With a 20 ms tape window, save a frame at mix time 0, sync to 10, pause there, and cue a voice in that first frame at 10. Keep syncing while paused until the first frames at 10 are evicted by the held-frame limit. The frame at 0 is still retained. Seeking to it uses the first surviving frame at 10 to determine the end of frame 0, so the tape cursor already includes the cue. The rewind parks the voice because it was cued after frame 0, and playing forward never cues it again.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/history/frames.ts, src/engine/time/transport/transport.ts
- size: design
- cause: tape cutoff inferred across a frame gap
- confidence: sure

## A numbered rewind leaves queued events from later paused frames
- where: src/engine/history/seek/seek.ts:558 (back)
- scenario: Pause a mix with history, save the numbered frame, then sync at a later wall timestamp and probe a stateless patch that calls setting.send. Leave the event queued and seek to the saved frame. Its timestamp equals the sought mix time, so the event survives and drain returns a send from a frame the rewind discarded.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/mix/mixer.ts
- size: design
- cause: queued events cut by timestamp alone
- confidence: sure

## A failed forward seek can discard retained stagger answers
- where: src/engine/history/seek/seek.ts:369 (seekTo)
- scenario: Use the throwing fit setup in test/seek-regressions.test.ts with a staggered voice in the first mix and a recent subject answer still within history. Seek far enough ahead that the proposed frame's history cutoff passes that answer, and let the second mix's fit throw. tick prunes the stagger journal before the fit runs. After rollback, seek to before the original subject meet and replay it. The journal can no longer supply the original answer, so the stagger callback is asked again.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/time/transport/transport.ts
- size: design
- cause: history pruning occurs before seek commits
- confidence: sure

## A store-backed paused span keeps leap entries for frames that were never paged
- where: src/engine/history/seek/leaps.ts:21 (leap)
- scenario: Run the paused-owner loop from test/seek-regressions.test.ts on a mix with a history store. Keep the transport paused and seek the same span forward once per sync. Frames.push evicts old paused frames by host time without handing them to paging, whose cutoff uses mix time. With a pager, leap keeps all the evicted frames' entries and their pending child references for as long as the span remains in memory.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/leaps.ts, src/engine/history/frames.ts
- size: function
- cause: pager bypasses retention for unpaged frames
- confidence: sure

## An interrupted backward seek leaves the transport on a partial frame
- where: src/engine/history/seek/seek.ts:393 (seekTo)
- scenario: With the two-mix fit setup from test/seek-regressions.test.ts, seek backward to a time between recorded syncs where moving the second mix past a child's end refits the span. If the fit throws, the tape cursor and pace have already moved back, newer frames have been removed, and the transport's now is already the requested time. The operation exits before ticking a matching frame or updating the host offset, leaving the transport with a frame number no longer in its frame history.
- evidence: read
- severity: medium
- size: design
- cause: backward interpolation mutates state before fallible move
- confidence: sure

## Files read

src/engine/history/seek/leaps.ts
src/engine/history/seek/seek.ts
<!-- done: 8 findings, files read: 2 -->
