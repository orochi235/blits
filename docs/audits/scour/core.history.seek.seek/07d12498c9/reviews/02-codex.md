## A seek to an earlier paused frame can restore a snapshot from a later frame
- where: src/engine/history/seek/seek.ts:72 (restore)
- scenario: Pause a taped mix and save its frame number before first probing a subject on an existing stateful voice. Sync again while paused and probe the subject for the first time in that later frame. Seek to the saved frame and probe the subject. The later frame's first snapshot qualifies by mix time and supplies the record, so the subject can inherit the later probe's initial state or captured host values. It should be met afresh as it was still unmet at the saved frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: snapshot lookup ignores the frame component of the seek target
- confidence: sure

## A seek loses a pending owner leap that survived a frame without a move
- where: src/engine/history/seek/leaps.ts:37 (leapBack)
- scenario: Seek a paused span owner forward across a pending fitted child, then sync again with the same host timestamp and save that frame number. The sync creates a frame without moving the mix, so the leap still waits for the next move. After advancing, seek back to the saved frame. The saved leap has an earlier sequence and is ignored, so a child whose start is behind the owner's restored clock can be marked live prematurely and the next move misses the leap handling.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: design
- cause: a leap's frame of creation is treated as its entire lifetime
- confidence: sure

## Seeking back can leave events in the drain queue from probes that had not happened
- where: src/engine/history/seek/seek.ts:541 (back)
- scenario: Save a frame at mix time 100 before probing a subject. First probe it at 200 on a fixed-step patch that catches up and sends an event from a step timestamped 80. Leave the queue undrained and seek back to the saved frame. The queue still yields the event stamped 80, even though its actual send happened in the abandoned future. With a per-frame send count restored to zero, probing forward can emit that event again.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: design
- cause: queued events are cut by simulated step time instead of their emission frame
- confidence: sure

## Repeated owner seeks can grow leap history indefinitely while mix time is paused
- where: src/engine/history/seek/leaps.ts:16 (leap)
- scenario: Keep a long-lived owner on a paused taped mix with finite history and no store. Each iteration seeks the owner's handle forward, then advances host time and syncs, which moves the stirred mix and consumes the leap while mix time stands still. The frame history eventually drops old paused frames by host age, but every leap keeps the same mix time and survives the filter. Memory and the work of each subsequent seek grow for as long as the loop runs.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: leap expiration ignores paused-frame retention
- confidence: sure

## A failed replay leaves the transport's last-frame host time in the future
- where: src/engine/history/seek/seek.ts:358 (seekTo)
- scenario: Record a handle fade using a mutable options object, seek back, then put NaN in the object's `over` and seek ahead through the fade. Replay ticks the fade's frame before fade validation throws. Rollback restores the saved sequence and host position but leaves `ticked` at the failed replay's frame. Correcting the options and retrying makes the tape treat that recorded stamp as off-run and place the fade after the failed frame's host time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rollback omits the last-frame host marker used by replay
- confidence: sure

## A frame seek can restore a rest decision from a later paused frame
- where: src/engine/history/seek/seek.ts:93 (restore)
- scenario: Probe a subject on a stateful voice to establish its record, start a rest fade, then pause and save a frame before probing that subject at the paused time. In a later sync at the same mix time, probe an input that makes the patch return rest. Seek back to the saved frame and probe with an input that would produce motion. The restored record inherits the later `restedAt` and the fold skips the patch entirely, although the subject had yet to rest at the saved frame. The stateless restoration branch applies the same check.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/subject/subject.ts, src/engine/history/history.ts, src/engine/history/pack.ts
- size: design
- cause: resting is recorded and restored only by mix time
- confidence: sure

## A backward seek can carry a deferred rate write onto the restored frame
- where: src/engine/history/seek/seek.ts:270 (seek)
- scenario: Run a taped mix at rate 1, let it go inert, read `inert` to put it to sleep, and write rate 2 while it sleeps. Seek by frame to a point before the rate write. The seek calls `unheld`, but `ramp` sees the same sleeping mix and defers the write again. An exact-frame restore does not move the mix or clear the deferred write, so the public rate still reports 2 immediately after the seek instead of the recorded rate 1.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: applying a deferred rate before seeking can defer it again
- confidence: sure

## Files read
src/engine/history/seek/leaps.ts
src/engine/history/seek/seek.ts
<!-- done: 7 findings, files read: 2 -->
